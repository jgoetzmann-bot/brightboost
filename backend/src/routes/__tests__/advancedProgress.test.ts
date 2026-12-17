import { beforeEach, describe, expect, it, vi } from "vitest";
import express from "express";
import request from "supertest";
import { ADVANCED_ACTIVITIES } from "@brightboost/greatwork-engine/dist/progression/advanced";
import { STEM_SET_3_IDS } from "@brightboost/greatwork-engine/dist/progression/stemSetIds";
const LAGOON_PROOF = {
  v: 1,
  band: "k2",
  solved: ["F", "F__", "S_", "SS_", "SPS", "SSF", "SFS", "F__", "S__"],
  kept: 1,
  changed: 8,
  ways: 9,
  reflection: "order",
};
const mocks = vi.hoisted(() => ({
  prisma: {
    progress: { findUnique: vi.fn(), findMany: vi.fn(), upsert: vi.fn() },
    activity: { findUnique: vi.fn() },
    enrollment: { findMany: vi.fn() },
    reedlightFinding: { findMany: vi.fn() },
    avatar: { findUnique: vi.fn() },
  },
  ensureAvatarWithBackfill: vi.fn(),
}));
vi.mock("../../utils/prisma", () => ({ default: mocks.prisma }));
vi.mock("../../services/game", () => ({
  ensureAvatarWithBackfill: mocks.ensureAvatarWithBackfill,
  checkUnlocks: vi.fn(),
  calculateStatGains: vi.fn(),
  XP_PER_ACTIVITY: 50,
  STAT_MAX: 100,
}));
vi.mock("../../utils/security", () => ({
  gameActionLimiter: (_req: unknown, _res: unknown, next: () => void) => next(),
}));
import progressRouter from "../progress";
const app = express();
app.use(express.json());
app.use((req, _res, next) => {
  req.user = { id: "learner", role: "student" };
  next();
});
app.use(progressRouter);
// A sentinel stops at the unchanged reward pipeline, proving the gate admitted the request.
app.use(
  (
    _error: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    res.status(418).json({ rewardPipelineReached: true });
  },
);
describe.each(ADVANCED_ACTIVITIES)(
  "$activityId server progress gate",
  (advanced) => {
    const body = {
      moduleSlug: advanced.slug,
      lessonId: advanced.lessonId,
      activityId: advanced.activityId,
      timeSpentS: 30,
      ...(advanced.activityId === "lantern-grove"
        ? {
            result: {
              gameKey: advanced.gameKey,
              score: 1,
              total: 1,
              streakMax: 0,
              roundsCompleted: 3,
              gameSpecific: { examples: 4, revisions: 2, reflection: "crown" },
            },
          }
        : advanced.activityId === "lupas-lagoon"
          ? {
              gradeBand: "k2",
              result: {
                gameKey: advanced.gameKey,
                score: 1,
                total: 1,
                streakMax: 0,
                roundsCompleted: 7,
                gameSpecific: LAGOON_PROOF,
              },
            }
          : advanced.activityId === "reedlight-expedition"
            ? {
                attemptId: "57ffe284-f1f1-4bc5-8b90-6241a9821d44",
                gradeBand: "k2",
                result: {
                  gameKey: advanced.gameKey,
                  reedlightReport: {
                    conditionId: "normal",
                    prediction: "mesh",
                    inflowMatched: true,
                    intervalMatched: true,
                    trials: [[5, 2]],
                    controlAnswer: null,
                    claimAnswer: "reed",
                  },
                },
              }
            : { result: undefined }),
    };
    beforeEach(() => {
      vi.clearAllMocks();
      mocks.prisma.progress.findUnique.mockResolvedValue(null);
      mocks.prisma.progress.upsert.mockResolvedValue({
        id: "checkpoint",
        timeSpentS: 30,
        status: "IN_PROGRESS",
      });
      mocks.prisma.activity.findUnique.mockResolvedValue({
        id: advanced.activityId,
        lessonId: advanced.lessonId,
        content: JSON.stringify({
          gameKey:
            "gameKey" in advanced ? advanced.gameKey : advanced.activityId,
        }),
        // #876: the writer resolves the curriculum chain.
        Lesson: {
          id: advanced.lessonId,
          Unit: { Module: { slug: advanced.slug } },
        },
      });
      mocks.prisma.avatar.findUnique.mockResolvedValue({
        stage: "SPECIALIZED",
        archetype: advanced.specialty,
      });
      mocks.prisma.progress.findMany.mockResolvedValue(
        [
          ...STEM_SET_3_IDS,
          ...("prerequisite" in advanced ? [advanced.prerequisite] : []),
        ].map((activityId) => ({ activityId })),
      );
      mocks.prisma.enrollment.findMany.mockResolvedValue([
        { course: { gradeBand: "k2" } },
      ]);
      mocks.prisma.reedlightFinding.findMany.mockResolvedValue([]);
      mocks.ensureAvatarWithBackfill.mockRejectedValue(
        new Error("reward pipeline sentinel"),
      );
    });

    it("rejects a forged module or lesson before rewards", async () => {
      for (const forged of [
        { ...body, moduleSlug: "foundation" },
        { ...body, lessonId: "other" },
      ]) {
        expect(
          (await request(app).post("/progress/complete-activity").send(forged))
            .status,
        ).toBe(400);
      }
      expect(mocks.ensureAvatarWithBackfill).not.toHaveBeenCalled();
    });
    it("rejects another specialty or missing Set 3 completion", async () => {
      mocks.prisma.avatar.findUnique.mockResolvedValueOnce({
        stage: "SPECIALIZED",
        archetype: advanced.specialty === "AI" ? "BIOTECH" : "AI",
      });
      expect(
        (await request(app).post("/progress/complete-activity").send(body))
          .status,
      ).toBe(403);
      mocks.prisma.progress.findMany.mockResolvedValueOnce(
        STEM_SET_3_IDS.slice(0, 4).map((activityId) => ({ activityId })),
      );
      expect(
        (await request(app).post("/progress/complete-activity").send(body))
          .status,
      ).toBe(403);
      expect(mocks.ensureAvatarWithBackfill).not.toHaveBeenCalled();
    });
    if ("prerequisite" in advanced) {
      it("requires persisted game one for both writers even in the correct branch", async () => {
        mocks.prisma.progress.findMany.mockResolvedValue(
          STEM_SET_3_IDS.map((activityId) => ({ activityId })),
        );
        for (const path of ["complete-activity", "checkpoint"])
          expect(
            (
              await request(app)
                .post("/progress/" + path)
                .send({ ...body, studentId: "learner" })
            ).status,
          ).toBe(403);
        expect(mocks.ensureAvatarWithBackfill).not.toHaveBeenCalled();
      });
    }
    if (advanced.activityId === "lantern-grove") {
      it("rejects missing guides and forged score units before rewards", async () => {
        for (const result of [
          undefined,
          { ...body.result, score: 50 },
          { ...body.result, gameSpecific: undefined },
        ]) {
          expect(
            (
              await request(app)
                .post("/progress/complete-activity")
                .send({ ...body, result })
            ).status,
          ).toBe(400);
        }
        expect(mocks.ensureAvatarWithBackfill).not.toHaveBeenCalled();
      });
    }
    if (advanced.activityId === "lupas-lagoon") {
      const post = (result: unknown, extras: Record<string, unknown> = {}) =>
        request(app)
          .post("/progress/complete-activity")
          .send({ ...body, ...extras, result });
      it("rejects a trail whose kept paths do not grant their wishes, before rewards", async () => {
        const sent = body.result as Record<string, unknown>;
        const forged = [...LAGOON_PROOF.solved];
        forged[3] = "S__";
        for (const result of [
          undefined,
          { ...sent, score: 50 },
          { ...sent, roundsCompleted: 3 },
          { ...sent, streakMax: 8 },
          { ...sent, gameSpecific: undefined },
          // The pictured starting paths are not answers.
          {
            ...sent,
            gameSpecific: {
              ...LAGOON_PROOF,
              solved: [
                "_",
                "FF_",
                "__",
                "S__",
                "S_S",
                "SSF",
                "SSF",
                "___",
                "___",
              ],
            },
          },
          // One wish answered by a path that leaves both results open.
          { ...sent, gameSpecific: { ...LAGOON_PROOF, solved: forged } },
          // Too few answers, a stone the place does not offer, an unknown field.
          {
            ...sent,
            gameSpecific: { ...LAGOON_PROOF, solved: forged.slice(1) },
          },
          {
            ...sent,
            gameSpecific: {
              ...LAGOON_PROOF,
              solved: ["P", ...LAGOON_PROOF.solved.slice(1)],
            },
          },
          { ...sent, gameSpecific: { ...LAGOON_PROOF, lucky: "0000" } },
          { ...sent, gameSpecific: { ...LAGOON_PROOF, v: 2 } },
        ])
          expect((await post(result)).status).toBe(400);
        expect(mocks.ensureAvatarWithBackfill).not.toHaveBeenCalled();
      });
      it("opens only after a saved Qubit Cove completion", async () => {
        expect(advanced).toMatchObject({
          specialty: "QUANTUM",
          prerequisite: "qubit_cove",
        });
        mocks.prisma.progress.findMany.mockResolvedValue(
          STEM_SET_3_IDS.map((activityId) => ({ activityId })),
        );
        const locked = await post(body.result);
        expect(locked.status).toBe(403);
        expect(locked.body.error).toBe(
          "Finish Qubit Cove before starting Lupa's Lagoon",
        );
        // Another specialty's first game does not open it either.
        mocks.prisma.progress.findMany.mockResolvedValue(
          [...STEM_SET_3_IDS, "sparbots", "biotrail"].map((activityId) => ({
            activityId,
          })),
        );
        expect((await post(body.result)).status).toBe(403);
        expect(mocks.ensureAvatarWithBackfill).not.toHaveBeenCalled();
      });
      it("holds the evidence to the grade band the request names", async () => {
        // Nine K–2 answers cannot stand in for the ten of grades 3–5.
        expect(
          (
            await post({
              ...(body.result as object),
              gameSpecific: { ...LAGOON_PROOF, band: "g3_5" },
            })
          ).status,
        ).toBe(400);
        expect((await post(body.result, { gradeBand: "g3_5" })).status).toBe(
          400,
        );
        const upper = {
          ...LAGOON_PROOF,
          band: "g3_5",
          solved: [
            "F",
            "FFF",
            "FS",
            "SFS",
            "PS_",
            "FSS",
            "SFS",
            "SSF",
            "SP_",
            "SFS",
          ],
        };
        expect(
          (
            await post(
              { ...(body.result as object), gameSpecific: upper },
              { gradeBand: "g3_5" },
            )
          ).status,
        ).toBe(418);
        expect(mocks.ensureAvatarWithBackfill).toHaveBeenCalledTimes(1);
      });
    }
    if (advanced.activityId === "reedlight-expedition") {
      it("does not write a checkpoint for an unenrolled learner", async () => {
        mocks.prisma.enrollment.findMany.mockResolvedValueOnce([]);
        expect(
          (
            await request(app)
              .post("/progress/checkpoint")
              .send({ ...body, studentId: "learner" })
          ).status,
        ).toBe(403);
        expect(mocks.prisma.progress.upsert).not.toHaveBeenCalled();
      });
      it("requires actual enrollment, a report for the class band, and the first condition", async () => {
        const post = (extras: Record<string, unknown>) =>
          request(app)
            .post("/progress/complete-activity")
            .send({ ...body, ...extras });
        expect((await post({ result: undefined })).status).toBe(400);
        mocks.prisma.enrollment.findMany.mockResolvedValueOnce([]);
        expect((await post({})).status).toBe(403);
        mocks.prisma.enrollment.findMany.mockResolvedValueOnce([
          { course: { gradeBand: "g3_5" } },
        ]);
        expect((await post({})).status).toBe(400);
        expect(
          (
            await post({
              result: {
                ...body.result,
                reedlightReport: {
                  ...("reedlightReport" in body.result!
                    ? body.result!.reedlightReport
                    : {}),
                  conditionId: "mixed",
                  trials: [[4, 4]],
                  claimAnswer: "close",
                },
              },
            })
          ).status,
        ).toBe(403);
        expect(mocks.ensureAvatarWithBackfill).not.toHaveBeenCalled();
      });
    }
    it("admits a matching earned specialty into the existing reward pipeline", async () => {
      const result = await request(app)
        .post("/progress/complete-activity")
        .send(body);
      expect(result.status).toBe(418);
      expect(mocks.ensureAvatarWithBackfill).toHaveBeenCalledWith("learner");
      expect(mocks.prisma.avatar.findUnique).toHaveBeenCalledWith({
        where: { studentId: "learner" },
        select: { stage: true, archetype: true },
      });
    });
    it("applies the same earned-specialty gate to checkpoints", async () => {
      const checkpoint = { ...body, studentId: "learner", completed: false };
      expect(
        (await request(app).post("/progress/checkpoint").send(checkpoint))
          .status,
      ).toBe(200);
      expect(mocks.prisma.progress.upsert).toHaveBeenCalledTimes(1);
      mocks.prisma.avatar.findUnique.mockResolvedValue({
        stage: "SPECIALIZED",
        archetype: advanced.specialty === "QUANTUM" ? "AI" : "QUANTUM",
      });
      expect(
        (await request(app).post("/progress/checkpoint").send(checkpoint))
          .status,
      ).toBe(403);
      expect(mocks.prisma.progress.upsert).toHaveBeenCalledTimes(1);
      expect(
        (
          await request(app)
            .post("/progress/checkpoint")
            .send({ ...checkpoint, moduleSlug: "foundation" })
        ).status,
      ).toBe(400);
      expect(
        (
          await request(app)
            .post("/progress/checkpoint")
            .send({ ...checkpoint, studentId: "another" })
        ).status,
      ).toBe(403);
    });
  },
);
