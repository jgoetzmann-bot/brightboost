import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

// Regression guard for the `game_completed` server capture.
//
// Diagnosed 2026-06-14: `game_completed` was showing zero data in PostHog.
// Root cause was H1 (benign) — no genuine first completions had occurred yet,
// NOT a wiring bug. This test pins the two properties that matter so a future
// refactor (moving the trackServer call, or tightening the idempotency guard)
// can't silently break the event:
//   1. A genuine FIRST completion fires `game_completed`.
//   2. A re-completion (already COMPLETED) does NOT fire it again.

// Hoisted prisma mock (per-file pattern used across the route tests).
const prismaMock = vi.hoisted(() => ({
  user: { findUnique: vi.fn() },
  progress: {
    findUnique: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    createMany: vi.fn(),
    updateMany: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    count: vi.fn(),
  },
  activityFinishReceipt: { createMany: vi.fn() },
  avatar: {
    findUnique: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    updateMany: vi.fn(),
    update: vi.fn(),
    create: vi.fn(),
  },
  activity: { findUnique: vi.fn() },
  // #628: no grades 3–5 enrollment, so the K–2 XP band.
  enrollment: { findFirst: vi.fn() },
  ability: { findMany: vi.fn() },
  unlockedAbility: { findMany: vi.fn(), createMany: vi.fn() },
  gamePersonalBest: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    upsert: vi.fn(),
  },
  $queryRaw: vi.fn(),
  $transaction: vi.fn(),
}));

vi.mock("../utils/prisma", () => ({ default: prismaMock }));

vi.mock("@prisma/client", () => ({
  PrismaClient: class {
    constructor() {
      return prismaMock;
    }
  },
}));

// Spy on the analytics shim so we can assert what is sent.
vi.mock("../services/analytics", () => ({
  trackServer: vi.fn(),
  shutdownAnalytics: vi.fn(),
  getAnalyticsClient: vi.fn(() => null),
}));

import app from "../server";
import { trackServer } from "../services/analytics";

const VALID_ACTIVITY = {
  id: "valid-activity",
  lessonId: "lesson-1",
  title: "Test Activity",
  kind: "INFO",
  order: 1,
  // #876: the writers resolve the curriculum chain and the declared game.
  content: JSON.stringify({ gameKey: "tank_trek" }),
  Lesson: { id: "lesson-1", Unit: { Module: { slug: "test-module" } } },
};

const AVATAR = {
  id: "avatar-1",
  studentId: "student-123",
  archetype: "AI",
  xp: 100,
  energy: 100,
  hp: 100,
  level: 1,
};

function gameCompletedCalls() {
  return (
    trackServer as unknown as { mock: { calls: unknown[][] } }
  ).mock.calls.filter((c) => c[1] === "game_completed");
}

describe("game_completed server capture", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Shared happy-path mocks for the reward pipeline.
    prismaMock.avatar.findUnique.mockResolvedValue(AVATAR);
    prismaMock.avatar.update.mockResolvedValue({ ...AVATAR, xp: 150 });
    // #877/#878: the reward transaction's call shape (see the mocked-seam
    // note at the top of progressConcurrency.test.ts).
    prismaMock.$transaction.mockImplementation((arg: unknown) =>
      typeof arg === "function"
        ? (arg as (tx: unknown) => unknown)(prismaMock)
        : Promise.all(arg as Promise<unknown>[]),
    );
    prismaMock.progress.createMany.mockResolvedValue({ count: 1 });
    prismaMock.progress.updateMany.mockResolvedValue({ count: 1 });
    prismaMock.$queryRaw.mockResolvedValue([AVATAR]);
    prismaMock.avatar.updateMany.mockResolvedValue({ count: 0 });
    prismaMock.progress.findUniqueOrThrow.mockResolvedValue({
      id: "prog-1",
      studentId: "student-123",
      moduleSlug: "test-module",
      lessonId: "lesson-1",
      activityId: "valid-activity",
      status: "COMPLETED",
      timeSpentS: 12,
    });
    prismaMock.activity.findUnique.mockResolvedValue(VALID_ACTIVITY);
    prismaMock.progress.count.mockResolvedValue(1);
    prismaMock.ability.findMany.mockResolvedValue([]);
    prismaMock.unlockedAbility.findMany.mockResolvedValue([]);
    prismaMock.unlockedAbility.createMany.mockResolvedValue({ count: 0 });
    prismaMock.gamePersonalBest.findUnique.mockResolvedValue(null);
    prismaMock.gamePersonalBest.create.mockResolvedValue({});
    prismaMock.gamePersonalBest.update.mockResolvedValue({});
    prismaMock.gamePersonalBest.upsert.mockResolvedValue({});
  });

  it("fires game_completed on a genuine first completion", async () => {
    prismaMock.progress.findUnique.mockResolvedValue(null); // never completed before
    prismaMock.progress.findUniqueOrThrow.mockResolvedValue({
      id: "prog-1",
      studentId: "student-123",
      activityId: "valid-activity",
      status: "COMPLETED",
    });

    const res = await request(app)
      .post("/api/progress/complete-activity")
      .set("Authorization", "Bearer mock-token-for-mvp")
      .send({
        moduleSlug: "test-module",
        lessonId: "lesson-1",
        activityId: "valid-activity",
        timeSpentS: 12,
        result: { gameKey: "tank_trek", score: 5 },
      });

    expect(res.status).toBe(200);
    expect(trackServer).toHaveBeenCalledWith(
      "student-123",
      "game_completed",
      expect.objectContaining({
        module_slug: "test-module",
        activity_id: "valid-activity",
        game_id: "tank_trek",
        score: 5,
        time_spent_seconds: 12,
      }),
    );
    expect(gameCompletedCalls()).toHaveLength(1);
  });

  it("captures one first completion and two finished attempts when a lost response is retried and then replayed", async () => {
    const first = "38fcd2ab-951d-41ec-bcab-a88a8110780d";
    const replay = "928b7d9c-890b-49d0-8fd6-1336facd9f16";
    const receipts = new Set<string>();
    const row = {
      id: "prog-1",
      studentId: "student-123",
      activityId: "valid-activity",
      status: "COMPLETED",
    };
    prismaMock.progress.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValue(row);
    prismaMock.activityFinishReceipt.createMany.mockImplementation(
      async ({ data }) => {
        const key = data.progressId + ":" + data.attemptId;
        if (receipts.has(key)) return { count: 0 };
        receipts.add(key);
        return { count: 1 };
      },
    );
    let ip = 0;
    const post = (attemptId: string) =>
      request(app)
        .post("/api/progress/complete-activity")
        .set("X-Forwarded-For", "192.0.2." + ++ip)
        .set("Authorization", "Bearer mock-token-for-mvp")
        .send({
          moduleSlug: "test-module",
          activityId: row.activityId,
          attemptId,
          gradeBand: "k2",
        });
    for (const id of [first, first, replay, replay])
      expect((await post(id)).status).toBe(200);
    expect(receipts.size).toBe(2);
    expect(gameCompletedCalls()).toHaveLength(1);
    expect(gameCompletedCalls()[0][2]).toMatchObject({
      progress_id: row.id,
      attempt_id: first,
      grade_band: "k2",
    });
    const attempts = vi
      .mocked(trackServer)
      .mock.calls.filter(([, kind]) => kind === "game_attempt_completed");
    expect(
      attempts.map(([, , props]) => [props?.attempt_id, props?.is_replay]),
    ).toEqual([
      [first, false],
      [replay, true],
    ]);
  });

  it("does NOT fire game_completed on a re-completion (idempotent)", async () => {
    // Activity already completed earlier — the guard must short-circuit.
    prismaMock.progress.findUnique.mockResolvedValue({
      id: "prog-1",
      studentId: "student-123",
      activityId: "valid-activity",
      status: "COMPLETED",
    });

    const res = await request(app)
      .post("/api/progress/complete-activity")
      .set("Authorization", "Bearer mock-token-for-mvp")
      .send({
        moduleSlug: "test-module",
        lessonId: "lesson-1",
        activityId: "valid-activity",
        timeSpentS: 12,
        result: { gameKey: "tank_trek", score: 5 },
      });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Already completed");
    expect(gameCompletedCalls()).toHaveLength(0);
    expect(prismaMock.progress.createMany).not.toHaveBeenCalled();
  });
});
