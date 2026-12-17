import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";

// Prisma mock (hoisted so it exists before the module mocks below apply).
const prismaMock = vi.hoisted(() => ({
  enrollment: {
    findUnique: vi.fn(),
  },
  course: {
    findFirst: vi.fn(),
  },
  creation: {
    create: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    findMany: vi.fn(),
  },
}));

vi.mock("@prisma/client", () => ({
  PrismaClient: class {
    constructor() {
      return prismaMock;
    }
  },
}));

vi.mock("../utils/prisma", () => ({
  default: new PrismaClient(),
}));

// Import app AFTER mocking.
import app from "../server";
import {
  creationCreateLimiter,
  creationEncouragementLimiter,
  creationUpdateLimiter,
} from "../utils/security";

const KID = "kid-1";
const OTHER_KID = "kid-2";
const TEACHER = "teacher-1";
const COURSE = "course-1";
const BURST_KID = "burst-kid";
const BURST_TEACHER = "burst-teacher";

function asStudent(id: string) {
  return { "x-user-id": id, "x-role": "student" } as Record<string, string>;
}
function asTeacher(id: string) {
  return { "x-user-id": id, "x-role": "teacher" } as Record<string, string>;
}

const validRaceTrack = {
  v: 1,
  name: "Turbo Loop",
  grid: { w: 6, h: 6 },
  pieces: [
    { x: 1, y: 2, type: "start", rot: 0 },
    { x: 2, y: 2, type: "finish", rot: 0 },
  ],
};

const validSoundDuet = {
  v: 1,
  name: "Moon Echo",
  band: "k2",
  pulses: 4,
  layers: {
    lead: [{ t: 0, soundId: "step" }],
    partner: [{ t: 3, soundId: "clap" }],
  },
  spots: ["tunnel"],
  coverPose: "highFive",
};

const dbCreation = {
  id: "creation-1",
  authorId: KID,
  courseId: COURSE,
  type: "race_track",
  title: "Turbo Loop",
  status: "IN_PROGRESS",
  content: validRaceTrack,
  createdAt: new Date("2026-06-25"),
  updatedAt: new Date("2026-06-25"),
  author: { name: "Ada Lovelace" },
};

describe("Creations routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.ALLOW_DEV_ROLE_HEADER = "1";

    for (const user of [
      { id: KID, role: "student" },
      { id: OTHER_KID, role: "student" },
      { id: TEACHER, role: "teacher" },
      { id: BURST_KID, role: "student" },
      { id: BURST_TEACHER, role: "teacher" },
    ] as const) {
      const key = `${user.role}:${user.id}`;
      creationCreateLimiter.resetKey(key);
      creationUpdateLimiter.resetKey(key);
      creationEncouragementLimiter.resetKey(key);
    }
  });

  describe("POST /api/creations", () => {
    it("lets an enrolled kid create a draft (201, IN_PROGRESS, first name only)", async () => {
      prismaMock.enrollment.findUnique.mockResolvedValue({ id: "enr-1" });
      prismaMock.creation.create.mockResolvedValue(dbCreation);

      const res = await request(app)
        .post("/api/creations")
        .set(asStudent(KID))
        .send({
          courseId: COURSE,
          type: "race_track",
          title: "Turbo Loop",
          content: validRaceTrack,
        });

      expect(res.status).toBe(201);
      expect(res.body.status).toBe("IN_PROGRESS");
      expect(res.body.authorName).toBe("Ada"); // first name only
      expect(res.body).not.toHaveProperty("content"); // payload not echoed
      expect(res.body.email).toBeUndefined();
    });

    it("rejects a kid who is not enrolled in the group (403)", async () => {
      prismaMock.enrollment.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .post("/api/creations")
        .set(asStudent(KID))
        .send({ courseId: COURSE, type: "race_track", content: {} });

      expect(res.status).toBe(403);
      expect(prismaMock.creation.create).not.toHaveBeenCalled();
    });

    it("rejects an unknown creation type (400)", async () => {
      const res = await request(app)
        .post("/api/creations")
        .set(asStudent(KID))
        .send({ courseId: COURSE, type: "free_text_blog", content: {} });

      expect(res.status).toBe(400);
    });

    it("rejects new Data Dash challenges even for enrolled authors", async () => {
      prismaMock.enrollment.findUnique.mockResolvedValue({ id: "enr-1" });
      const res = await request(app)
        .post("/api/creations")
        .set(asStudent(KID))
        .send({
          courseId: COURSE,
          type: "data_dash_challenge",
          content: {
            v: 1,
            cardIds: ["bean", "fern", "pine", "moss"],
            sortRule: "waterNeed",
            inferRule: "growthSpeed",
          },
        });
      expect(res.status).toBe(400);
      expect(prismaMock.creation.create).not.toHaveBeenCalled();
    });

    it("keeps old Data Dash drafts closed to play, edits and boosts", async () => {
      prismaMock.creation.findUnique.mockResolvedValue({
        ...dbCreation,
        type: "data_dash_challenge",
      });
      prismaMock.enrollment.findUnique.mockResolvedValue({ id: "enr-1" });
      prismaMock.course.findFirst.mockResolvedValue({ id: COURSE });
      const url = "/api/creations/creation-1";
      expect((await request(app).get(url).set(asStudent(KID))).status).toBe(
        404,
      );
      expect(
        (
          await request(app)
            .patch(url)
            .set(asStudent(KID))
            .send({ status: "SHARED" })
        ).status,
      ).toBe(404);
      expect(
        (
          await request(app)
            .post(url + "/encourage")
            .set(asTeacher(TEACHER))
        ).status,
      ).toBe(404);
      expect(prismaMock.creation.update).not.toHaveBeenCalled();
    });

    it("forbids a teacher from authoring a creation (403)", async () => {
      const res = await request(app)
        .post("/api/creations")
        .set(asTeacher(TEACHER))
        .send({ courseId: COURSE, type: "race_track", content: {} });

      expect(res.status).toBe(403);
    });

    it("replaces a crafted title with the derived title on create", async () => {
      prismaMock.enrollment.findUnique.mockResolvedValue({ id: "enr-1" });
      prismaMock.creation.create.mockResolvedValue({
        ...dbCreation,
        title: "Turbo Loop",
      });

      const res = await request(app)
        .post("/api/creations")
        .set(asStudent(KID))
        .send({
          courseId: COURSE,
          type: "race_track",
          title: "this should be ignored",
          content: validRaceTrack,
        });

      expect(res.status).toBe(201);
      expect(prismaMock.creation.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            title: "Turbo Loop",
          }),
        }),
      );
    });

    it("rejects a challenge with unexpected extra keys (422)", async () => {
      prismaMock.enrollment.findUnique.mockResolvedValue({ id: "enr-1" });

      const res = await request(app)
        .post("/api/creations")
        .set(asStudent(KID))
        .send({
          courseId: COURSE,
          type: "race_track",
          content: { ...validRaceTrack, surprise: "not allowed" },
        });

      expect(res.status).toBe(422);
      expect(prismaMock.creation.create).not.toHaveBeenCalled();
    });

    // ── race_track (Set 3 · Boost Track Builder) ──

    it("lets an enrolled kid save a rideable race_track (201)", async () => {
      prismaMock.enrollment.findUnique.mockResolvedValue({ id: "enr-1" });
      prismaMock.creation.create.mockResolvedValue({
        ...dbCreation,
        type: "race_track",
        title: "Turbo Loop",
        content: validRaceTrack,
      });

      const res = await request(app)
        .post("/api/creations")
        .set(asStudent(KID))
        .send({
          courseId: COURSE,
          type: "race_track",
          content: validRaceTrack,
        });

      expect(res.status).toBe(201);
      expect(prismaMock.creation.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ title: "Turbo Loop" }),
        }),
      );
    });

    it("rejects race_track content with unknown keys (422 — strict parse, #668 closed)", async () => {
      prismaMock.enrollment.findUnique.mockResolvedValue({ id: "enr-1" });

      const res = await request(app)
        .post("/api/creations")
        .set(asStudent(KID))
        .send({
          courseId: COURSE,
          type: "race_track",
          content: { ...validRaceTrack, smuggled: "extra key" },
        });

      expect(res.status).toBe(422);
      expect(prismaMock.creation.create).not.toHaveBeenCalled();
    });

    it("rejects a race_track that is not rideable start→finish (422)", async () => {
      prismaMock.enrollment.findUnique.mockResolvedValue({ id: "enr-1" });

      const res = await request(app)
        .post("/api/creations")
        .set(asStudent(KID))
        .send({
          courseId: COURSE,
          type: "race_track",
          content: {
            ...validRaceTrack,
            pieces: [
              { x: 1, y: 3, type: "start", rot: 0 },
              { x: 6, y: 6, type: "finish", rot: 0 },
            ],
          },
        });

      expect(res.status).toBe(422);
      expect(prismaMock.creation.create).not.toHaveBeenCalled();
    });

    it("lets an enrolled kid save a valid sound_duet", async () => {
      prismaMock.enrollment.findUnique.mockResolvedValue({ id: "enr-1" });
      prismaMock.creation.create.mockResolvedValue({
        ...dbCreation,
        type: "sound_duet",
        title: "Moon Echo",
        content: validSoundDuet,
      });

      const res = await request(app)
        .post("/api/creations")
        .set(asStudent(KID))
        .send({
          courseId: COURSE,
          type: "sound_duet",
          content: validSoundDuet,
        });

      expect(res.status).toBe(201);
      expect(prismaMock.creation.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ title: "Moon Echo" }),
        }),
      );
    });

    it("rejects sound_duet content with unknown keys", async () => {
      prismaMock.enrollment.findUnique.mockResolvedValue({ id: "enr-1" });

      const res = await request(app)
        .post("/api/creations")
        .set(asStudent(KID))
        .send({
          courseId: COURSE,
          type: "sound_duet",
          content: { ...validSoundDuet, smuggled: "extra key" },
        });

      expect(res.status).toBe(422);
      expect(prismaMock.creation.create).not.toHaveBeenCalled();
    });

    it("rate-limits a burst from one student after the creation limit", async () => {
      prismaMock.enrollment.findUnique.mockResolvedValue({ id: "enr-1" });
      prismaMock.creation.create.mockResolvedValue(dbCreation);

      const statuses: number[] = [];
      for (let attempt = 0; attempt < 4; attempt += 1) {
        const res = await request(app)
          .post("/api/creations")
          .set(asStudent(BURST_KID))
          .send({
            courseId: COURSE,
            type: "race_track",
            content: validRaceTrack,
          });
        statuses.push(res.status);
      }

      expect(statuses).toEqual([201, 201, 201, 429]);
      expect(prismaMock.creation.create).toHaveBeenCalledTimes(3);
    });

    it("does not make 30 classmates on one IP share a creation bucket", async () => {
      prismaMock.enrollment.findUnique.mockResolvedValue({ id: "enr-1" });
      prismaMock.creation.create.mockResolvedValue(dbCreation);

      const statuses = await Promise.all(
        Array.from({ length: 30 }, async (_, index) => {
          const res = await request(app)
            .post("/api/creations")
            .set(asStudent(`classmate-${index}`))
            .send({
              courseId: COURSE,
              type: "race_track",
              content: validRaceTrack,
            });
          return res.status;
        }),
      );

      expect(statuses).toEqual(Array(30).fill(201));
    });
  });

  describe("PATCH /api/creations/:id", () => {
    it.each(["gear_pair", "coach_card"])(
      "keeps a %s private even when the author asks to publish it",
      async (type) => {
        prismaMock.creation.findUnique.mockResolvedValue({
          ...dbCreation,
          type,
          authorId: KID,
        });
        for (const body of [
          { status: "SHARED" },
          { status: "COMPLETE" },
          { title: "typed text" },
        ]) {
          const res = await request(app)
            .patch("/api/creations/creation-1")
            .set(asStudent(KID))
            .send(body);
          expect(res.status).toBe(422);
        }
        expect(prismaMock.creation.update).not.toHaveBeenCalled();
      },
    );
    it("lets the author share their own WIP (kid-initiated SHARED)", async () => {
      prismaMock.creation.findUnique.mockResolvedValue({
        id: "creation-1",
        authorId: KID,
        type: "race_track",
      });
      prismaMock.creation.update.mockResolvedValue({
        ...dbCreation,
        status: "SHARED",
      });

      const res = await request(app)
        .patch("/api/creations/creation-1")
        .set(asStudent(KID))
        .send({ status: "SHARED" });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe("SHARED");
    });

    it("forbids a different kid from editing someone else's creation (403)", async () => {
      prismaMock.creation.findUnique.mockResolvedValue({
        id: "creation-1",
        authorId: KID,
        type: "race_track",
      });

      const res = await request(app)
        .patch("/api/creations/creation-1")
        .set(asStudent(OTHER_KID))
        .send({ status: "SHARED" });

      expect(res.status).toBe(403);
      expect(prismaMock.creation.update).not.toHaveBeenCalled();
    });

    it("404s for a missing creation", async () => {
      prismaMock.creation.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .patch("/api/creations/nope")
        .set(asStudent(KID))
        .send({ status: "COMPLETE" });

      expect(res.status).toBe(404);
    });

    it("replaces a crafted title with the derived title on update", async () => {
      prismaMock.creation.findUnique.mockResolvedValue({
        id: "creation-1",
        authorId: KID,
        type: "race_track",
        content: validRaceTrack,
      });
      prismaMock.creation.update.mockResolvedValue({
        ...dbCreation,
        title: "Turbo Loop",
      });

      const res = await request(app)
        .patch("/api/creations/creation-1")
        .set(asStudent(KID))
        .send({
          title: "this should be ignored",
          content: validRaceTrack,
        });

      expect(res.status).toBe(200);
      expect(prismaMock.creation.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            title: "Turbo Loop",
          }),
        }),
      );
    });

    it("rejects unexpected extra keys on update (422)", async () => {
      prismaMock.creation.findUnique.mockResolvedValue({
        id: "creation-1",
        authorId: KID,
        type: "race_track",
        content: validRaceTrack,
      });

      const res = await request(app)
        .patch("/api/creations/creation-1")
        .set(asStudent(KID))
        .send({
          content: { ...validRaceTrack, surprise: "not allowed" },
        });

      expect(res.status).toBe(422);
      expect(prismaMock.creation.update).not.toHaveBeenCalled();
    });

    it("rate-limits repeated updates in their own bucket", async () => {
      prismaMock.creation.findUnique.mockResolvedValue({
        id: "creation-1",
        authorId: BURST_KID,
        type: "race_track",
        content: validRaceTrack,
      });
      prismaMock.creation.update.mockResolvedValue(dbCreation);

      const statuses: number[] = [];
      for (let attempt = 0; attempt < 4; attempt += 1) {
        const res = await request(app)
          .patch("/api/creations/creation-1")
          .set(asStudent(BURST_KID))
          .send({ status: "SHARED" });
        statuses.push(res.status);
      }

      expect(statuses).toEqual([200, 200, 200, 429]);
      expect(prismaMock.creation.update).toHaveBeenCalledTimes(3);
    });
  });

  describe("GET /api/creations?courseId=", () => {
    it("does not expose a peer's kid-editable profile name", async () => {
      prismaMock.enrollment.findUnique.mockResolvedValue({ id: "enr-1" });
      prismaMock.creation.findMany.mockResolvedValue([dbCreation]);

      const res = await request(app)
        .get(`/api/creations?courseId=${COURSE}`)
        .set(asStudent(OTHER_KID));

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].authorName).toBeNull();
      expect(res.body[0].email).toBeUndefined();
    });

    it("lets the owning teacher read the group gallery", async () => {
      prismaMock.course.findFirst.mockResolvedValue({ id: COURSE });
      prismaMock.creation.findMany.mockResolvedValue([dbCreation]);

      const res = await request(app)
        .get(`/api/creations?courseId=${COURSE}`)
        .set(asTeacher(TEACHER));

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].authorName).toBe("Ada");
    });

    it("lets the author see their own first name", async () => {
      prismaMock.enrollment.findUnique.mockResolvedValue({ id: "enr-1" });
      prismaMock.creation.findMany.mockResolvedValue([dbCreation]);

      const res = await request(app)
        .get(`/api/creations?courseId=${COURSE}`)
        .set(asStudent(KID));

      expect(res.status).toBe(200);
      expect(res.body[0].authorName).toBe("Ada");
    });

    it("projects track thumbnails and keeps other creations private", async () => {
      prismaMock.enrollment.findUnique.mockResolvedValue({ id: "enr-1" });
      prismaMock.creation.findMany.mockResolvedValue([
        { ...dbCreation, type: "great_work_machine" },
        {
          ...dbCreation,
          id: "creation-2",
          type: "race_track",
          title: "Turbo Loop",
          content: { ...validRaceTrack, internalNote: "never expose" },
        },
      ]);

      const res = await request(app)
        .get(`/api/creations?courseId=${COURSE}`)
        .set(asStudent(KID));

      expect(res.status).toBe(200);
      const other = res.body.find((c: { id: string }) => c.id === "creation-1");
      const track = res.body.find((c: { id: string }) => c.id === "creation-2");
      expect(other.content).toBeUndefined(); // other types stay lean
      expect(track.content).toEqual(validRaceTrack); // card can draw the thumbnail
      expect(track.content).not.toHaveProperty("internalNote");
    });

    it("forbids a non-member (403)", async () => {
      prismaMock.enrollment.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .get(`/api/creations?courseId=${COURSE}`)
        .set(asStudent(OTHER_KID));

      expect(res.status).toBe(403);
    });

    it("400s when courseId is missing", async () => {
      const res = await request(app).get("/api/creations").set(asStudent(KID));

      expect(res.status).toBe(400);
    });
  });

  describe("GET /api/creations/:id", () => {
    it("returns a shared creation WITH content to a group member", async () => {
      prismaMock.creation.findUnique.mockResolvedValue({
        ...dbCreation,
        status: "SHARED",
      });
      prismaMock.enrollment.findUnique.mockResolvedValue({ id: "enr-1" });

      const res = await request(app)
        .get("/api/creations/creation-1")
        .set(asStudent(OTHER_KID));

      expect(res.status).toBe(200);
      expect(res.body.content).toEqual(validRaceTrack); // playable payload
      expect(res.body.authorName).toBeNull();
    });

    it.each([
      ["race_track", validRaceTrack],
      ["sound_duet", validSoundDuet],
    ])("returns the complete %s projection", async (type, content) => {
      prismaMock.creation.findUnique.mockResolvedValue({
        ...dbCreation,
        type,
        content,
        status: "SHARED",
      });
      prismaMock.enrollment.findUnique.mockResolvedValue({ id: "enr-1" });

      const res = await request(app)
        .get("/api/creations/creation-1")
        .set(asStudent(OTHER_KID));

      expect(res.status).toBe(200);
      expect(res.body.content).toEqual(content);
    });

    it("lets the author fetch their own unshared draft", async () => {
      prismaMock.creation.findUnique.mockResolvedValue(dbCreation); // IN_PROGRESS
      prismaMock.enrollment.findUnique.mockResolvedValue({ id: "enr-1" });

      const res = await request(app)
        .get("/api/creations/creation-1")
        .set(asStudent(KID));

      expect(res.status).toBe(200);
      expect(res.body.authorName).toBe("Ada");
    });

    it("hides an unshared draft from another group member (403)", async () => {
      prismaMock.creation.findUnique.mockResolvedValue(dbCreation); // IN_PROGRESS, author KID
      prismaMock.enrollment.findUnique.mockResolvedValue({ id: "enr-1" });

      const res = await request(app)
        .get("/api/creations/creation-1")
        .set(asStudent(OTHER_KID));

      expect(res.status).toBe(403);
    });

    it("forbids a non-member (403)", async () => {
      prismaMock.creation.findUnique.mockResolvedValue({
        ...dbCreation,
        status: "SHARED",
      });
      prismaMock.enrollment.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .get("/api/creations/creation-1")
        .set(asStudent(OTHER_KID));

      expect(res.status).toBe(403);
    });

    it("404s for a missing creation", async () => {
      prismaMock.creation.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .get("/api/creations/nope")
        .set(asStudent(KID));

      expect(res.status).toBe(404);
    });

    it("does not return unexpected content keys", async () => {
      prismaMock.creation.findUnique.mockResolvedValue({
        ...dbCreation,
        status: "SHARED",
        content: { ...validRaceTrack, surprise: "not shared" },
      });
      prismaMock.enrollment.findUnique.mockResolvedValue({ id: "enr-1" });

      const res = await request(app)
        .get("/api/creations/creation-1")
        .set(asStudent(OTHER_KID));

      expect(res.status).toBe(200);
      expect(res.body.content).toEqual(validRaceTrack);
      expect(res.body.content).not.toHaveProperty("surprise");
    });
  });

  describe("POST /api/creations/:id/encourage", () => {
    it("lets the owning teacher boost a creation", async () => {
      prismaMock.creation.findUnique.mockResolvedValue({
        id: "creation-1",
        courseId: COURSE,
      });
      prismaMock.course.findFirst.mockResolvedValue({ id: COURSE });
      prismaMock.creation.update.mockResolvedValue({ encouragements: 3 });

      const res = await request(app)
        .post("/api/creations/creation-1/encourage")
        .set(asTeacher(TEACHER))
        .send({});

      expect(res.status).toBe(200);
      expect(res.body.encouragements).toBe(3);
    });

    it("forbids a kid from boosting (adults only)", async () => {
      const res = await request(app)
        .post("/api/creations/creation-1/encourage")
        .set(asStudent(KID))
        .send({});

      expect(res.status).toBe(403);
      expect(prismaMock.creation.update).not.toHaveBeenCalled();
    });

    it("forbids a teacher who does not own the group", async () => {
      prismaMock.creation.findUnique.mockResolvedValue({
        id: "creation-1",
        courseId: COURSE,
      });
      prismaMock.course.findFirst.mockResolvedValue(null); // not their course

      const res = await request(app)
        .post("/api/creations/creation-1/encourage")
        .set(asTeacher("teacher-2"))
        .send({});

      expect(res.status).toBe(403);
    });

    it("rate-limits a burst of boosts from one adult", async () => {
      prismaMock.creation.findUnique.mockResolvedValue({
        id: "creation-1",
        courseId: COURSE,
      });
      prismaMock.course.findFirst.mockResolvedValue({ id: COURSE });
      prismaMock.creation.update.mockResolvedValue({ encouragements: 3 });

      const statuses: number[] = [];
      for (let attempt = 0; attempt < 4; attempt += 1) {
        const res = await request(app)
          .post("/api/creations/creation-1/encourage")
          .set(asTeacher(BURST_TEACHER))
          .send({});
        statuses.push(res.status);
      }

      expect(statuses).toEqual([200, 200, 200, 429]);
      expect(prismaMock.creation.update).toHaveBeenCalledTimes(3);
    });
  });
});
