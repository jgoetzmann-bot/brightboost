import { describe, it, expect, vi } from "vitest";
import request from "supertest";

// Mock Prisma — prep content is a static in-file catalog; only the per-teacher
// checklist state touches the DB.
vi.mock("../utils/prisma", () => ({
  default: {
    teacherPrepChecklist: {
      findMany: vi.fn().mockResolvedValue([]),
      findUnique: vi.fn().mockResolvedValue(null),
      upsert: vi.fn(),
    },
  },
}));

// Mock auth middleware to allow role simulation (same pattern as modules.test.ts)
vi.mock("../utils/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../utils/auth")>();
  return {
    ...actual,
    authenticateToken: (req: any, _res: any, next: any) => {
      if (req.user) return next();
      if (req.headers["x-test-role"]) {
        req.user = { id: "test-teacher", role: req.headers["x-test-role"] };
        return next();
      }
      next();
    },
  };
});

// Import app AFTER mocking
import app from "../server";
import { MODULE_PREP_DATA } from "./teacherPrep";
import {
  HIDDEN_MODULE_SLUGS,
  STEM_SET_1_IDS,
  STEM_SET_2_IDS,
  STEM_SET_3_IDS,
} from "@brightboost/greatwork-engine/dist/progression/stemSetIds";
const activeSlugs = [...STEM_SET_1_IDS, ...STEM_SET_2_IDS, ...STEM_SET_3_IDS]
  .map((id) => "k2-stem-" + id)
  .filter((slug) => !HIDDEN_MODULE_SLUGS.has(slug));

describe("teacher prep catalog (#K2 adult support)", () => {
  it("contains no archived or gated module slugs", () => {
    for (const slug of HIDDEN_MODULE_SLUGS) {
      expect(MODULE_PREP_DATA).not.toHaveProperty(slug);
    }
  });

  it("covers exactly the active modules that have authored prep guides", () => {
    expect(Object.keys(MODULE_PREP_DATA).sort()).toEqual(
      [...activeSlugs].sort(),
    );
  });

  it.each(activeSlugs)(
    "serves a complete guide in both languages at %s",
    async (slug) => {
      const read = (lang: string) =>
        request(app)
          .get(`/api/teacher/prep/${slug}?lang=${lang}`)
          .set("x-test-role", "teacher")
          .expect(200);
      const [en, es] = await Promise.all([read("en"), read("es")]);
      for (const { body } of [en, es]) {
        expect(body.prepMinutes).toBeGreaterThan(0);
        expect(body.estimatedMinutes).toBe(
          body.pacingGuide.reduce(
            (sum: number, p: { minutes: number }) => sum + p.minutes,
            0,
          ),
        );
        for (const field of [
          "objectives",
          "materials",
          "misconceptions",
          "discussionBefore",
          "turnAndTalk",
        ]) {
          expect(body[field].length).toBeGreaterThan(0);
        }
        expect(body.discussionAfter.length).toBeGreaterThanOrEqual(3);
        expect(body.discussionAfter.length).toBeLessThanOrEqual(5);
      }
      for (const field of [
        "instructions",
        "setup",
        "rephrase",
        "whenStuck",
        "readerSupport",
      ]) {
        expect(en.body[field]).toEqual(expect.any(String));
        expect(es.body[field]).toEqual(expect.any(String));
        expect(es.body[field]).not.toEqual(en.body[field]);
      }
      expect(es.body.discussionAfter).not.toEqual(en.body.discussionAfter);
      expect(es.body.guideLanguage).toBe("es");
    },
  );

  it("identifies the English guide when an unauthored language is requested", async () => {
    const { body } = await request(app)
      .get("/api/teacher/prep/k2-stem-tank-trek?lang=vi")
      .set("x-test-role", "teacher")
      .expect(200);
    expect(body.guideLanguage).toBe("en");
  });

  it("GET /api/teacher/prep lists only catalog modules, all with hasPrep", async () => {
    const res = await request(app)
      .get("/api/teacher/prep")
      .set("x-test-role", "teacher");
    expect(res.status).toBe(200);
    const slugs = res.body.map((r: { moduleSlug: string }) => r.moduleSlug);
    expect(slugs.sort()).toEqual(Object.keys(MODULE_PREP_DATA).sort());
    expect(
      res.body.every((r: { hasPrep: boolean }) => r.hasPrep === true),
    ).toBe(true);
    expect(slugs).not.toContain("k2-stem-sequencing");
  });

  it("GET /api/teacher/prep/:slug 404s for the archived sequencing module", async () => {
    const res = await request(app)
      .get("/api/teacher/prep/k2-stem-sequencing")
      .set("x-test-role", "teacher");
    expect(res.status).toBe(404);
  });

  it.each([
    ["k2-stem-rhyme-ride", "Rima"],
    ["k2-stem-bounce-buds", "Célula"],
    ["k2-stem-gotcha-gears", "Depurar"],
  ])(
    "serves the full Spanish guide for %s with its original pacing",
    async (slug, term) => {
      const r = await request(app)
        .get("/api/teacher/prep/" + slug + "?lang=es")
        .set("x-test-role", "teacher");
      expect(r.status).toBe(200);
      const en = MODULE_PREP_DATA[slug];
      expect(r.body.vocabulary.map((v: { term: string }) => v.term)).toContain(
        term,
      );
      for (const key of [
        "objectives",
        "vocabulary",
        "prerequisites",
        "misconceptions",
        "discussionBefore",
        "discussionAfter",
        "turnAndTalk",
        "materials",
      ] as const) {
        expect(r.body[key]).toHaveLength(en[key].length);
        expect(r.body[key]).not.toEqual(en[key]);
      }
      expect(
        r.body.pacingGuide.map((v: { minutes: number }) => v.minutes),
      ).toEqual(en.pacingGuide.map((v) => v.minutes));
      expect(r.body.pacingGuide[0].label).toMatch(/^Calentamiento/);
      expect(r.body.checklist).toBeNull();
    },
  );

  it("GET /api/teacher/prep/:slug serves an active module's prep data", async () => {
    const res = await request(app)
      .get("/api/teacher/prep/k2-stem-rhyme-ride")
      .set("x-test-role", "teacher");
    expect(res.status).toBe(200);
    expect(res.body.moduleSlug).toBe("k2-stem-rhyme-ride");
    expect(res.body.objectives.length).toBeGreaterThan(0);
    expect(res.body.pacingGuide.length).toBeGreaterThan(0);
  });
});
