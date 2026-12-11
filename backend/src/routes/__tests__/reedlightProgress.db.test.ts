import { randomUUID } from "crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import request from "supertest";
import {
  REEDLIGHT_ACTIVITY_ID as activityId,
  REEDLIGHT_SLUG as slug,
  REEDLIGHT_LESSON_ID as lessonId,
  REEDLIGHT_GAME_KEY as gameKey,
} from "@brightboost/greatwork-engine/dist/progression/advanced";
import { STEM_SET_3_IDS } from "@brightboost/greatwork-engine/dist/progression/stemSetIds";
import {
  SAMPLES,
  type Band,
  type Condition,
} from "@brightboost/greatwork-engine/dist/progression/reedlight";
import { bindTestDatabase, runTag } from "../../__tests__/helpers/testDb";
// This suite exercises more than the test limiter's five requests in one session.
vi.mock("../../utils/security", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../utils/security")>()),
  gameActionLimiter: (_req: unknown, _res: unknown, next: () => void) => next(),
}));
const url = bindTestDatabase();
describe.skipIf(!url)("Reedlight classroom journal on PostgreSQL", () => {
  const tag = runTag(),
    teacher = "rlt-" + tag,
    student = "rls-" + tag,
    course = "rlc-" + tag;
  let db: typeof import("../../utils/prisma").default,
    app: typeof import("../../server").default;
  let createdModule: string | undefined;
  const headers = { "x-role": "student", "x-user-id": student };
  beforeAll(async () => {
    process.env.ALLOW_DEV_ROLE_HEADER = "1";
    db = (await import("../../utils/prisma")).default;
    app = (await import("../../server")).default;
    await db.user.createMany({
      data: [
        { id: teacher, name: "Test teacher", role: "teacher" },
        { id: student, name: "Test learner", role: "student" },
      ],
    });
    if (!(await db.module.findUnique({ where: { slug } }))) {
      const m = await db.module.create({
        data: {
          slug,
          title: "Reedlight",
          description: "Test field report",
          level: "K-2",
          published: true,
        },
      });
      createdModule = m.id;
      const u = await db.unit.create({
        data: { moduleId: m.id, teacherId: teacher, title: "Marsh", order: 1 },
      });
      await db.lesson.create({
        data: { id: lessonId, unitId: u.id, title: "Dock", order: 1 },
      });
      await db.activity.create({
        data: {
          id: activityId,
          lessonId,
          title: "Reedlight",
          kind: "INTERACT",
          order: 1,
          content: JSON.stringify({ gameKey }),
        },
      });
    }
    await db.course.create({
      data: {
        id: course,
        name: "Field lab",
        gradeBand: "g3_5",
        teacherId: teacher,
      },
    });
    await db.avatar.create({
      data: {
        studentId: student,
        archetype: "BIOTECH",
        stage: "SPECIALIZED",
        level: 10,
        xp: 100,
      },
    });
    await db.progress.createMany({
      data: STEM_SET_3_IDS.map((id) => ({
        studentId: student,
        activityId: id,
        moduleSlug: "test-mastery",
        status: "COMPLETED" as const,
      })),
    });
  });
  afterAll(async () => {
    if (createdModule) {
      await db.activity.deleteMany({ where: { id: activityId } });
      await db.lesson.deleteMany({ where: { id: lessonId } });
      await db.unit.deleteMany({ where: { moduleId: createdModule } });
      await db.module.deleteMany({ where: { id: createdModule } });
    }
    await db.gamePersonalBest.deleteMany({ where: { studentId: student } });
    await db.enrollment.deleteMany({ where: { studentId: student } });
    await db.course.deleteMany({ where: { id: course } });
    await db.user.deleteMany({ where: { id: { in: [student, teacher] } } });
    await db.$disconnect();
  });
  it("requires earned access, credits one finish, and preserves findings across retries, conditions and bands", async () => {
    const submit = (
      cond: Condition,
      band: Band,
      attemptId: string = randomUUID(),
      overrides = {},
    ) =>
      request(app)
        .post("/api/progress/complete-activity")
        .set(headers)
        .send({
          activityId,
          moduleSlug: slug,
          lessonId,
          gradeBand: band,
          attemptId,
          result: {
            gameKey,
            reedlightReport: {
              conditionId: cond,
              prediction: "mesh",
              inflowMatched: true,
              intervalMatched: true,
              trials: SAMPLES[cond][band].slice(0, band === "k2" ? 1 : 3),
              controlAnswer: band === "k2" ? null : "fixed",
              claimAnswer: cond === "mixed" ? "close" : "reed",
              ...overrides,
            },
          },
        });
    const journal = () =>
      request(app).get("/api/progress/reedlight/journal").set(headers);
    expect((await journal()).status).toBe(403);
    await db.progress.create({
      data: {
        studentId: student,
        activityId: "biotrail",
        moduleSlug: "advanced-biotech-biotrail",
        status: "COMPLETED",
      },
    });
    expect((await journal()).status).toBe(403);
    await db.enrollment.create({
      data: { studentId: student, courseId: course },
    });
    expect((await journal()).body).toEqual({
      gradeBand: "g3_5",
      completedConditions: [],
    });
    expect((await submit("storm", "g3_5")).status).toBe(403);
    expect((await submit("normal", "k2")).status).toBe(400);
    expect(
      (await submit("normal", "g3_5", randomUUID(), { claimAnswer: "drink" }))
        .status,
    ).toBe(400);
    const receipt = randomUUID();
    const both = await Promise.all([
      submit("normal", "g3_5", receipt),
      submit("normal", "g3_5", receipt),
    ]);
    expect(both.map((r) => r.status)).toEqual([200, 200]);
    expect(
      both.map((r) => r.body.reward.xpDelta).sort((a, b) => a - b),
    ).toEqual([0, 60]);
    const progress = await db.progress.findUniqueOrThrow({
      where: { studentId_activityId: { studentId: student, activityId } },
    });
    const saved = await db.reedlightFinding.findFirstOrThrow({
      where: { progressId: progress.id },
    });
    for (const condition of ["mixed", "storm", "normal"] as const) {
      const r = await submit(condition, "g3_5");
      expect(r.status, r.text).toBe(200);
      expect(r.body.reward.xpDelta).toBe(0);
    }
    expect((await journal()).body.completedConditions).toEqual([
      "normal",
      "storm",
      "mixed",
    ]);
    await db.course.update({
      where: { id: course },
      data: { gradeBand: "k2" },
    });
    expect((await journal()).body).toEqual({
      gradeBand: "k2",
      completedConditions: [],
    });
    expect((await submit("normal", "k2")).body.reward.xpDelta).toBe(0);
    // The initial 100 XP plus one grades 3–5 award, even after changing bands.
    const avatar = await db.avatar.findUniqueOrThrow({
      where: { studentId: student },
      select: { xp: true },
    });
    expect(avatar.xp).toBe(160);
    const findings = await db.reedlightFinding.findMany({
      where: { progressId: progress.id },
    });
    expect(findings).toHaveLength(4);
    expect(
      findings.find(
        (f) => f.gradeBand === "g3_5" && f.conditionId === "normal",
      ),
    ).toEqual(saved);
    expect(
      (await db.progress.findUniqueOrThrow({ where: { id: progress.id } }))
        .updatedAt,
    ).toEqual(progress.updatedAt);
  });
});
