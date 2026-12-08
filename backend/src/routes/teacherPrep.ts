import { Router } from "express";
import type { Request, Response } from "express";
import prisma from "../utils/prisma";
import { requireRole } from "../utils/auth";

import { MODULE_PREP_DATA } from "../data/teacherPrepEn";
import { READER_SUPPORT } from "../data/teacherPrepTypes";
import { SPANISH_PREP } from "../data/teacherPrepEs";

const router = Router();

// GET /api/teacher/prep/:moduleSlug — Get prep data for a module
router.get(
  "/teacher/prep/:moduleSlug",
  requireRole("teacher"),
  async (req: Request, res: Response) => {
    try {
      const { moduleSlug } = req.params;
      const teacherId = req.user!.id;

      const prepData = Object.prototype.hasOwnProperty.call(
        MODULE_PREP_DATA,
        moduleSlug,
      )
        ? MODULE_PREP_DATA[moduleSlug]
        : undefined;
      if (!prepData) {
        return res
          .status(404)
          .json({ error: "No prep data found for this module" });
      }

      // Fetch teacher's checklist state
      const checklist = await prisma.teacherPrepChecklist.findUnique({
        where: { teacherId_moduleSlug: { teacherId, moduleSlug } },
      });

      const translated =
        req.query.lang === "es" ? SPANISH_PREP[moduleSlug] : undefined;
      let guide = prepData;
      if (translated) {
        const { pacingLabels, ...copy } = translated;
        guide = {
          ...prepData,
          ...copy,
          pacingGuide: prepData.pacingGuide.map((step, i) => ({
            ...step,
            label: pacingLabels[i],
          })),
        };
      }
      res.json({
        moduleSlug,
        ...guide,
        guideLanguage: translated ? "es" : "en",
        readerSupport: READER_SUPPORT[translated ? "es" : "en"],
        checklist: checklist
          ? { items: checklist.items, completedAt: checklist.completedAt }
          : null,
      });
    } catch (err) {
      console.error("Error fetching prep data:", err);
      res.status(500).json({ error: "Failed to fetch prep data" });
    }
  },
);

// PUT /api/teacher/prep/:moduleSlug/checklist — Save checklist state
router.put(
  "/teacher/prep/:moduleSlug/checklist",
  requireRole("teacher"),
  async (req: Request, res: Response) => {
    try {
      const { moduleSlug } = req.params;
      const teacherId = req.user!.id;
      const { items } = req.body;

      if (!items || typeof items !== "object") {
        return res.status(400).json({ error: "Items must be an object" });
      }

      // Check if all items are complete
      const allComplete = Object.values(items).every((v) => v === true);

      const checklist = await prisma.teacherPrepChecklist.upsert({
        where: { teacherId_moduleSlug: { teacherId, moduleSlug } },
        create: {
          teacherId,
          moduleSlug,
          items,
          completedAt: allComplete ? new Date() : null,
        },
        update: {
          items,
          completedAt: allComplete ? new Date() : null,
        },
      });

      res.json(checklist);
    } catch (err) {
      console.error("Error saving checklist:", err);
      res.status(500).json({ error: "Failed to save checklist" });
    }
  },
);

// GET /api/teacher/prep — List all modules with prep status
router.get(
  "/teacher/prep",
  requireRole("teacher"),
  async (req: Request, res: Response) => {
    try {
      const teacherId = req.user!.id;

      const checklists = await prisma.teacherPrepChecklist.findMany({
        where: { teacherId },
      });

      const checklistMap = Object.fromEntries(
        checklists.map((c) => [
          c.moduleSlug,
          { items: c.items, completedAt: c.completedAt },
        ]),
      );

      const moduleSlugs = Object.keys(MODULE_PREP_DATA);
      const result = moduleSlugs.map((slug) => ({
        moduleSlug: slug,
        hasPrep: true,
        checklist: checklistMap[slug] || null,
      }));

      res.json(result);
    } catch (err) {
      console.error("Error fetching prep list:", err);
      res.status(500).json({ error: "Failed to fetch prep list" });
    }
  },
);

export default router;
export { MODULE_PREP_DATA };
