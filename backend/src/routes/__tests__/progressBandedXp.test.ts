import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

/**
 * #628 — banded XP (B4 in docs/audits/g35-first-set-audit.md).
 *
 * A grades 3–5 learner earns XP_PER_ACTIVITY × 1.2 per activity; K–2 is
 * unchanged. The band comes from the learner's enrollments
 * (Course.gradeBand, the same rule as the client's `useGradeBand`), never
 * from the request body. The multiplier is applied BEFORE the anti-exploit
 * clamp, and the clamp's ceiling is the band's own per-activity maximum, so
 * no roundsCompleted can lift an award past it. Replays still award nothing.
 *
 * RED on main (ef9b6123): every g3_5 expectation below receives the K–2
 * award; the K–2 rows pass unchanged.
 */

const prismaMock = vi.hoisted(() => ({
  user: { findUnique: vi.fn() },
  progress: {
    findUnique: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    createMany: vi.fn(),
    findMany: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    count: vi.fn(),
  },
  avatar: {
    findUnique: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    updateMany: vi.fn(),
    update: vi.fn(),
    create: vi.fn(),
  },
  activity: { findUnique: vi.fn() },
  enrollment: { findFirst: vi.fn() },
  ability: { findMany: vi.fn() },
  unlockedAbility: { findMany: vi.fn(), createMany: vi.fn() },
  gamePersonalBest: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  },
  activityFinishReceipt: { createMany: vi.fn() },
  $queryRaw: vi.fn(),
  $transaction: vi.fn(),
}));

vi.mock("../../utils/prisma", () => ({ default: prismaMock }));

vi.mock("@prisma/client", () => ({
  PrismaClient: class {
    constructor() {
      return prismaMock;
    }
  },
}));

vi.mock("../../services/analytics", () => ({
  trackServer: vi.fn(),
  shutdownAnalytics: vi.fn(),
  getAnalyticsClient: vi.fn(() => null),
}));

import app from "../../server";

/** The learner the mock bearer token authenticates as (utils/auth.ts). */
const SESSION_STUDENT = "student-123";
const ROUNDS = 8;

const ACTIVITY = {
  id: "banded-activity",
  lessonId: "lesson-1",
  title: "Banded Activity",
  kind: "INTERACT",
  order: 1,
  content: JSON.stringify({
    gameKey: "move_measure",
    rounds: Array.from({ length: ROUNDS }, (_, i) => ({ id: i })),
  }),
  Lesson: { id: "lesson-1", Unit: { Module: { slug: "test-module" } } },
};

const AVATAR = {
  id: "avatar-1",
  studentId: SESSION_STUDENT,
  archetype: null,
  stage: "GENERAL",
  xp: 100,
  energy: 50,
  hp: 50,
  level: 1,
  speed: 0,
  control: 0,
  focus: 0,
};

const ROW = {
  id: "prog-1",
  studentId: SESSION_STUDENT,
  moduleSlug: "test-module",
  lessonId: "lesson-1",
  activityId: ACTIVITY.id,
  status: "COMPLETED",
  timeSpentS: 45,
};

const ZERO_REWARD = {
  xpDelta: 0,
  levelDelta: 0,
  energyDelta: 0,
  hpDelta: 0,
  newAbilitiesDelta: 0,
};

/**
 * The learner's enrolled courses' `gradeBand` values. `enrollment.findFirst`
 * answers from them the way PostgreSQL would for the route's query: a row
 * only when the student id AND the course band match the `where` exactly.
 */
let enrolledBands: string[] = [];

function armDb() {
  prismaMock.enrollment.findFirst.mockImplementation(
    async ({
      where,
    }: {
      where: { studentId?: unknown; course?: { gradeBand?: unknown } };
    }) => {
      if (where.studentId !== SESSION_STUDENT) return null;
      const hit = enrolledBands.find((b) => b === where.course?.gradeBand);
      return hit === undefined ? null : { id: `enr-${hit}` };
    },
  );
  prismaMock.$transaction.mockImplementation((arg: unknown) =>
    typeof arg === "function"
      ? (arg as (tx: unknown) => unknown)(prismaMock)
      : Promise.all(arg as Promise<unknown>[]),
  );
  prismaMock.activity.findUnique.mockResolvedValue(ACTIVITY);
  prismaMock.avatar.findUnique.mockResolvedValue(AVATAR);
  prismaMock.$queryRaw.mockResolvedValue([AVATAR]);
  // The stored XP is whatever the reward increment says, so the response's
  // xpDelta (what ActivityPlayer shows) is the server's own award.
  prismaMock.avatar.update.mockImplementation(
    async ({ data }: { data: { xp: { increment: number } } }) => ({
      ...AVATAR,
      xp: AVATAR.xp + data.xp.increment,
    }),
  );
  prismaMock.avatar.updateMany.mockResolvedValue({ count: 0 });
  prismaMock.progress.findUnique.mockResolvedValue(null);
  prismaMock.progress.createMany.mockResolvedValue({ count: 1 });
  prismaMock.progress.updateMany.mockResolvedValue({ count: 1 });
  prismaMock.progress.findUniqueOrThrow.mockResolvedValue(ROW);
  // One completed activity: level stays 1, no level bonus.
  prismaMock.progress.count.mockResolvedValue(1);
  prismaMock.ability.findMany.mockResolvedValue([]);
  prismaMock.unlockedAbility.findMany.mockResolvedValue([]);
  prismaMock.unlockedAbility.createMany.mockResolvedValue({ count: 0 });
  prismaMock.activityFinishReceipt.createMany.mockResolvedValue({ count: 1 });
}

let ipSeq = 0;
function complete(body: Record<string, unknown> = {}) {
  ipSeq += 1;
  return request(app)
    .post("/api/progress/complete-activity")
    .set("Authorization", "Bearer mock-token-for-mvp")
    .set("X-Forwarded-For", `198.51.100.${ipSeq}`)
    .send({
      moduleSlug: "test-module",
      lessonId: "lesson-1",
      activityId: ACTIVITY.id,
      timeSpentS: 45,
      ...body,
    });
}

/** The XP increment the reward transaction wrote, and the reply's xpDelta. */
async function awardFor(body: Record<string, unknown> = {}) {
  prismaMock.avatar.update.mockClear();
  const res = await complete(body);
  expect(res.status).toBe(200);
  expect(prismaMock.avatar.update).toHaveBeenCalledTimes(1);
  const increment = prismaMock.avatar.update.mock.calls[0][0].data.xp
    .increment as number;
  expect(res.body.reward.xpDelta).toBe(increment);
  return increment;
}

const rounds = (roundsCompleted: number) => ({ result: { roundsCompleted } });

beforeEach(() => {
  vi.clearAllMocks();
  enrolledBands = [];
  armDb();
});

describe("#628 banded XP — POST /api/progress/complete-activity", () => {
  it("BX-1: K–2 awards are exactly main's (no rounds, partial, full, over-reported)", async () => {
    for (const bands of [["k2"], []]) {
      enrolledBands = bands;
      expect(await awardFor()).toBe(50);
      expect(await awardFor(rounds(0))).toBe(0);
      expect(await awardFor(rounds(1))).toBe(6); // round(1/8 × 50)
      expect(await awardFor(rounds(3))).toBe(19); // round(3/8 × 50)
      expect(await awardFor(rounds(4))).toBe(25);
      expect(await awardFor(rounds(8))).toBe(50);
      expect(await awardFor(rounds(1000))).toBe(50);
    }
    // The whole K–2 reward write is main's, not only its XP.
    expect(prismaMock.avatar.update.mock.calls[0][0].data).toEqual({
      xp: { increment: 50 },
      energy: 55,
      hp: 52,
      speed: 2,
      control: 1,
      focus: 1,
    });
  });

  it("BX-2: a g3_5 learner earns 1.2× — 60 for a full activity", async () => {
    enrolledBands = ["g3_5"];
    expect(await awardFor()).toBe(60);
    expect(await awardFor(rounds(ROUNDS))).toBe(60);
    expect(await awardFor(rounds(4))).toBe(30);
    expect(await awardFor(rounds(0))).toBe(0);
  });

  it("BX-3: scaling happens BEFORE the clamp, and the clamp still caps at the band's maximum", async () => {
    enrolledBands = ["g3_5"];
    // Before the clamp: the fraction applies to the scaled maximum.
    // round(1/8 × 60) = 8; scaling after the clamp gives round(6 × 1.2) = 7.
    expect(await awardFor(rounds(1))).toBe(8);
    expect(await awardFor(rounds(3))).toBe(23); // round(22.5)
    // An over-reported roundsCompleted would be 1000/8 × 60 = 7500 unclamped;
    // the clamp holds it at the g3_5 ceiling — never 72 (scaled twice),
    // never above 60.
    expect(await awardFor(rounds(1000))).toBe(60);
    for (let rc = 0; rc <= ROUNDS + 2; rc++) {
      expect(await awardFor(rounds(rc))).toBe(
        Math.round((Math.min(rc, ROUNDS) / ROUNDS) * 60),
      );
    }
  });

  it("BX-4: the band is the session learner's enrollment, never the body's gradeBand", async () => {
    enrolledBands = ["k2"];
    expect(await awardFor({ gradeBand: "g3_5" })).toBe(50);
    enrolledBands = ["g3_5"];
    expect(await awardFor({ gradeBand: "k2" })).toBe(60);
    expect(prismaMock.enrollment.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { studentId: SESSION_STUDENT, course: { gradeBand: "g3_5" } },
      }),
    );
  });

  it("BX-5: any g3_5 enrollment is g3_5 (as useGradeBand); unknown or missing bands fall back to K–2", async () => {
    enrolledBands = ["k2", "g3_5"];
    expect(await awardFor()).toBe(60);
    for (const unknown of [["g6_8"], ["G3_5"], [""], ["g3-5"]]) {
      enrolledBands = unknown;
      expect(await awardFor()).toBe(50);
    }
  });

  it("BX-6: a g3_5 replay still awards 0 XP", async () => {
    enrolledBands = ["g3_5"];
    prismaMock.progress.findUnique.mockResolvedValue(ROW);
    const res = await complete(rounds(ROUNDS));
    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Already completed");
    expect(res.body.reward).toEqual(ZERO_REWARD);
    expect(prismaMock.avatar.update).not.toHaveBeenCalled();
    // A replay returns before the award is sized: no band query at all.
    expect(prismaMock.enrollment.findFirst).not.toHaveBeenCalled();
  });

  it("BX-7: a g3_5 request that loses the completion claim awards 0 XP", async () => {
    enrolledBands = ["g3_5"];
    prismaMock.progress.updateMany.mockResolvedValue({ count: 0 });
    prismaMock.progress.findUnique
      .mockResolvedValueOnce(null) // pre-claim read: not completed yet
      .mockResolvedValue(ROW); // the racing winner's committed row
    const res = await complete();
    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Already completed");
    expect(res.body.reward).toEqual(ZERO_REWARD);
    expect(prismaMock.avatar.update).not.toHaveBeenCalled();
    // Unlike a replay, the band WAS resolved (the claim is decided later,
    // inside the transaction): a sized g3_5 award still never lands.
    expect(prismaMock.enrollment.findFirst).toHaveBeenCalledTimes(1);
  });

  it("BX-8: level-up stays count-based and its bonus unscaled when the XP is scaled", async () => {
    enrolledBands = ["g3_5"];
    // Two completed activities → level 2 (1 + ⌊2/2⌋).
    prismaMock.progress.count.mockResolvedValue(2);
    prismaMock.avatar.updateMany.mockResolvedValue({ count: 1 });
    prismaMock.avatar.findUniqueOrThrow.mockResolvedValue({
      ...AVATAR,
      level: 2,
      xp: AVATAR.xp + 60 + 100,
    });
    const res = await complete();
    expect(res.status).toBe(200);
    expect(prismaMock.avatar.update.mock.calls[0][0].data.xp).toEqual({
      increment: 60,
    });
    expect(prismaMock.avatar.updateMany).toHaveBeenCalledWith({
      where: { id: AVATAR.id, level: { lt: 2 } },
      data: { level: 2, xp: { increment: 100 } },
    });
    expect(res.body.reward.xpDelta).toBe(160);
    expect(res.body.reward.levelDelta).toBe(1);
  });
});
