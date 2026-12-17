import { Router, Request, Response } from "express";
import { z } from "zod";
import prisma from "../utils/prisma";
import { requireAuth, requireRole, type UserRole } from "../utils/auth";
import {
  CREATION_TYPES,
  deriveCreationTitle,
  validateCreationContent,
  type CreationType,
} from "../services/creationContent";
import { MACHINE_TYPE } from "../services/greatWorkMachines";
import { serializeCreationContent } from "../services/creationContentSerializer";
import {
  creationCreateLimiter,
  creationEncouragementLimiter,
  creationUpdateLimiter,
} from "../utils/security";

// Phase 0 — Creations CRUD (the "kid makes something" foundation).
//
// Authorization model (child-safety critical):
//   - Writes (POST/PATCH) are AUTHOR-ONLY and student-only. A kid creates and
//     edits their own creation; nobody else can write it. `SHARED` (viewable
//     while unfinished) is therefore always kid-initiated by construction —
//     adults have no endpoint to change a kid's status.
//   - Reads (GET ?courseId=) are GROUP-SCOPED. A requester must belong to the
//     group (teacher/owner, admin, or enrolled student). The gallery exposes
//     only SHARED|COMPLETE creations, plus the requester's OWN drafts. Adults
//     and the author may see the author's first name. Student peers receive no
//     profile-derived name, so kid-editable text cannot reach the class.

const router = Router();
const RETIRED_CHALLENGE = "data_dash_challenge";
const GALLERY_CONTENT_TYPES = new Set(["race_track", "sound_duet"]);

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

const createCreationSchema = z.object({
  courseId: z.string().min(1),
  type: z.enum(CREATION_TYPES),
  title: z.string().max(120).optional(),
  content: z.unknown(),
});

const patchCreationSchema = z
  .object({
    title: z.string().max(120).nullable().optional(),
    content: z.unknown().optional(),
    status: z.enum(["IN_PROGRESS", "SHARED", "COMPLETE"]).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: "no fields to update",
  });

const listQuerySchema = z.object({
  courseId: z.string().min(1),
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Expose a first name / display name only — never a full name or email. */
function firstName(name: string | null | undefined): string {
  if (!name) return "";
  return name.trim().split(/\s+/)[0] ?? "";
}

/**
 * True if the user belongs to the group (Course). Teachers/admins by ownership,
 * students by enrollment. This is the single group-boundary gate for reads.
 */
async function isGroupMember(
  userId: string,
  role: string,
  courseId: string,
): Promise<boolean> {
  if (role === "admin") return true;

  if (role === "teacher") {
    const course = await prisma.course.findFirst({
      where: { id: courseId, teacherId: userId },
      select: { id: true },
    });
    return !!course;
  }

  const enrollment = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId: userId, courseId } },
    select: { id: true },
  });
  return !!enrollment;
}

// Gallery shows SHARED|COMPLETE to the group; the author additionally sees
// their own IN_PROGRESS drafts. One definition, two representations (Prisma
// filter + in-memory boolean) so the forms cannot silently diverge.
export const VISIBLE_STATUSES = ["SHARED", "COMPLETE"] as const;

/** Prisma filter form — for list queries. */
export function visibleToWhere(userId: string) {
  return {
    OR: [{ status: { in: [...VISIBLE_STATUSES] } }, { authorId: userId }],
  };
}

/** In-memory form — for a single already-fetched creation. */
export function isVisibleTo(
  creation: { status: string; authorId: string },
  userId: string,
): boolean {
  return (
    (VISIBLE_STATUSES as readonly string[]).includes(creation.status) ||
    creation.authorId === userId
  );
}

type CreationDTO = {
  id: string;
  courseId: string;
  type: string;
  title: string | null;
  status: string;
  encouragements: number;
  authorId: string;
  authorName: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type GalleryViewer = {
  id: string;
  role: UserRole;
};

/**
 * Profile names are kid-editable and therefore not safe peer-facing copy.
 * Fail closed: only the author or an adult role receives the first name.
 */
function authorNameFor(
  creation: {
    authorId: string;
    author?: { name: string | null } | null;
  },
  viewer: GalleryViewer,
): string | null {
  const canSeeAuthorName =
    creation.authorId === viewer.id ||
    viewer.role === "teacher" ||
    viewer.role === "admin";

  return canSeeAuthorName ? firstName(creation.author?.name) : null;
}

function toDTO(
  c: {
    id: string;
    courseId: string;
    type: string;
    title: string | null;
    status: string;
    encouragements?: number;
    authorId: string;
    createdAt: Date;
    updatedAt: Date;
    author?: { name: string | null } | null;
  },
  viewer: GalleryViewer,
): CreationDTO {
  return {
    id: c.id,
    courseId: c.courseId,
    type: c.type,
    title: c.title,
    status: c.status,
    encouragements: c.encouragements ?? 0,
    authorId: c.authorId,
    authorName: authorNameFor(c, viewer),
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
}

// ---------------------------------------------------------------------------
// POST /creations — author (kid) creates a creation (status: IN_PROGRESS)
// ---------------------------------------------------------------------------

router.post(
  "/creations",
  requireAuth,
  requireRole("student"),
  creationCreateLimiter,
  async (req: Request, res: Response) => {
    const parsed = createCreationSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const { courseId, type, content } = parsed.data;

    // Author must belong to the group they are publishing into.
    const enrolled = await prisma.enrollment.findUnique({
      where: {
        studentId_courseId: { studentId: req.user!.id, courseId },
      },
      select: { id: true },
    });
    if (!enrolled) {
      return res.status(403).json({ error: "not a member of this group" });
    }

    const check = validateCreationContent(type as CreationType, content);
    if (!check.ok) {
      return res.status(422).json({ error: check.error });
    }

    const derivedTitle = deriveCreationTitle(type as CreationType, content);

    const creation = await prisma.creation.create({
      data: {
        authorId: req.user!.id,
        courseId,
        type,
        title: derivedTitle ?? null,
        content: content as object,
        // status defaults to IN_PROGRESS (private draft) at the DB layer.
      },
      include: { author: { select: { name: true } } },
    });

    return res.status(201).json(toDTO(creation, req.user!));
  },
);

// ---------------------------------------------------------------------------
// PATCH /creations/:id — author-only edit (title/content/status)
// ---------------------------------------------------------------------------

router.patch(
  "/creations/:id",
  requireAuth,
  requireRole("student"),
  creationUpdateLimiter,
  async (req: Request, res: Response) => {
    const parsed = patchCreationSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }

    const existing = await prisma.creation.findUnique({
      where: { id: req.params.id },
      select: { id: true, authorId: true, type: true, content: true },
    });
    if (!existing || existing.type === RETIRED_CHALLENGE) {
      return res.status(404).json({ error: "creation not found" });
    }
    // Author-only: even another enrolled kid cannot edit someone else's work.
    if (existing.authorId !== req.user!.id) {
      return res.status(403).json({ error: "not the author" });
    }

    // Partner play is local. A workshop draft stays private to its author.
    if (
      (existing.type === "gear_pair" || existing.type === "coach_card") &&
      (parsed.data.title !== undefined ||
        (parsed.data.status && parsed.data.status !== "IN_PROGRESS"))
    ) {
      return res.status(422).json({ error: "private_workshop_draft" });
    }
    if (existing.type === MACHINE_TYPE) {
      return res.status(403).json({ error: "use_machine_shelf" });
    }

    const data: {
      title?: string | null;
      content?: object;
      status?: "IN_PROGRESS" | "SHARED" | "COMPLETE";
    } = {};

    let effectiveContent = undefined;

    if (parsed.data.status !== undefined) data.status = parsed.data.status;
    if (parsed.data.content !== undefined) {
      const check = validateCreationContent(
        existing.type as CreationType,
        parsed.data.content,
      );
      if (!check.ok) {
        return res.status(422).json({ error: check.error });
      }

      effectiveContent = parsed.data.content as object;
      data.content = effectiveContent;
    }

    const derivedTitle = deriveCreationTitle(
      existing.type as CreationType,
      effectiveContent ?? existing.content,
    );

    if (derivedTitle !== null) {
      data.title = derivedTitle;
    } else {
      data.title = null;
    }

    const updated = await prisma.creation.update({
      where: { id: existing.id },
      data,
      include: { author: { select: { name: true } } },
    });

    return res.json(toDTO(updated, req.user!));
  },
);

// ---------------------------------------------------------------------------
// GET /creations?courseId= — group-scoped gallery read
// ---------------------------------------------------------------------------

router.get("/creations", requireAuth, async (req: Request, res: Response) => {
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: "courseId is required" });
  }
  const { courseId } = parsed.data;

  const member = await isGroupMember(req.user!.id, req.user!.role, courseId);
  if (!member) {
    return res.status(403).json({ error: "not a member of this group" });
  }

  // Gallery visibility: SHARED|COMPLETE to the group; author also sees drafts.
  // See visibleToWhere / isVisibleTo next to isGroupMember.
  const creations = await prisma.creation.findMany({
    where: {
      courseId,
      type: { not: RETIRED_CHALLENGE },
      ...visibleToWhere(req.user!.id),
    },
    include: { author: { select: { name: true } } },
    orderBy: { updatedAt: "desc" },
  });

  // Thumbnail-bearing creation types need their small layout payload in the
  // gallery. Project it through the same type-aware read boundary as the
  // single-creation endpoint so manually inserted fields never leak.
  return res.json(
    creations.map((creation) => {
      const dto = toDTO(creation, req.user!);
      if (!GALLERY_CONTENT_TYPES.has(creation.type)) return dto;

      const content = serializeCreationContent(creation.type, creation.content);
      return content === null ? dto : { ...dto, content };
    }),
  );
});

// ---------------------------------------------------------------------------
// GET /creations/:id — single creation WITH content (to play it). Group-scoped.
// ---------------------------------------------------------------------------

router.get(
  "/creations/:id",
  requireAuth,
  async (req: Request, res: Response) => {
    const creation = await prisma.creation.findUnique({
      where: { id: req.params.id },
      include: { author: { select: { name: true } } },
    });
    if (!creation || creation.type === RETIRED_CHALLENGE) {
      return res.status(404).json({ error: "creation not found" });
    }

    const member = await isGroupMember(
      req.user!.id,
      req.user!.role,
      creation.courseId,
    );
    if (!member) {
      return res.status(403).json({ error: "not a member of this group" });
    }

    if (!isVisibleTo(creation, req.user!.id)) {
      return res.status(403).json({ error: "creation is not shared" });
    }

    // Single-get includes content so the creation can actually be played.
    return res.json({
      ...toDTO(creation, req.user!),
      content: serializeCreationContent(creation.type, creation.content),
    });
  },
);

// ---------------------------------------------------------------------------
// POST /creations/:id/encourage — adult-only, text-free "give a boost".
// Teachers/parents (teacher role) or admins, scoped to their group. No kid
// reactions in Phase 0, so this is the only write a non-author can make.
// ---------------------------------------------------------------------------

router.post(
  "/creations/:id/encourage",
  requireAuth,
  creationEncouragementLimiter,
  async (req: Request, res: Response) => {
    if (req.user!.role !== "teacher" && req.user!.role !== "admin") {
      return res.status(403).json({ error: "only adults can encourage" });
    }

    const creation = await prisma.creation.findUnique({
      where: { id: req.params.id },
      select: { id: true, courseId: true, type: true },
    });
    if (!creation || creation.type === RETIRED_CHALLENGE) {
      return res.status(404).json({ error: "creation not found" });
    }

    const member = await isGroupMember(
      req.user!.id,
      req.user!.role,
      creation.courseId,
    );
    if (!member) {
      return res.status(403).json({ error: "not a member of this group" });
    }

    const updated = await prisma.creation.update({
      where: { id: creation.id },
      data: { encouragements: { increment: 1 } },
      select: { encouragements: true },
    });

    return res.json({ encouragements: updated.encouragements });
  },
);

export default router;
