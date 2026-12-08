/**
 * #855 — the backend's notion of "Set 3 complete" must be the shared canonical
 * activity-ID list, not a hand-typed copy.
 *
 * Before the fix both routes hardcoded `set3-game-1..5`. Two of those IDs
 * (`set3-game-1`, `set3-game-3`) are seeded by nothing — the real activities
 * are `track-maker` (prisma/seed.cjs) and `echo-avenue` — so the
 * `POST /avatar/select-archetype` gate could never be satisfied and
 * `GET /student/stats` undercounted Set 3 forever.
 *
 * These tests drive the behavior through the routes, not through the constants,
 * so they stay honest if the constants move again.
 *
 * The routes import the canon through the emitted-artifact specifier, so
 * loading them reads `shared/dist` — which a parallel worker
 * (sharedEngineProbe.emit.test.ts) rebuilds mid-run. Both the app and the
 * expected IDs are therefore loaded in `beforeAll`, after an idempotent
 * `build:shared`, rather than statically: nothing in this file touches
 * `shared/dist` before that build.
 *
 * This file is also the suite's loudest reaction to a stale `shared/dist`:
 * its expectations come from the built canon, but its scenarios name real IDs
 * (`track-maker`, `echo-avenue`, the legacy fakes), so a dist that disagrees
 * with the source fails here instead of passing quietly. That is a side
 * effect, not a freshness guard — the neighbouring
 * `backend/src/__tests__/stemSetIdsResolution.test.ts` owns resolution, and a
 * real freshness guard is still open in `docs/architecture/shared-code.md`.
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { describe, it, expect, vi, beforeAll, beforeEach } from "vitest";
import request from "supertest";

const prismaMock = vi.hoisted(() => ({
  $transaction: vi.fn(),
  avatar: {
    findUnique: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    createMany: vi.fn(),
    updateMany: vi.fn(),
  },
  progress: { findMany: vi.fn(), count: vi.fn() },
  activity: { findMany: vi.fn(), count: vi.fn() },
  pulseResponse: { count: vi.fn() },
  ability: { findMany: vi.fn() },
  unlockedAbility: { findMany: vi.fn(), createMany: vi.fn() },
}));

vi.mock("../../utils/prisma", () => ({ default: prismaMock }));

const REPO_ROOT = path.resolve(__dirname, "../../../..");
const BACKEND_DIR = path.join(REPO_ROOT, "backend");
const TSC_BIN = path.join(
  BACKEND_DIR,
  "node_modules",
  "typescript",
  "bin",
  "tsc",
);
const PKG_LINK = path.join(
  BACKEND_DIR,
  "node_modules",
  "@brightboost",
  "greatwork-engine",
);
const SHARED_TSCONFIG = path.join(REPO_ROOT, "shared", "tsconfig.json");

type Canon =
  typeof import("@brightboost/greatwork-engine/dist/progression/stemSetIds");

let app: typeof import("../../server").default;
let STEM_SET_1_IDS: Canon["STEM_SET_1_IDS"];
let STEM_SET_2_IDS: Canon["STEM_SET_2_IDS"];
let STEM_SET_3_IDS: Canon["STEM_SET_3_IDS"];
/** The IDs a student can actually earn today: every seeded Set 1/2/3 activity. */
let ALL_REAL_SEEDED_IDS: string[];

// Fail loudly on a bad environment — never skip (G-017).
beforeAll(async () => {
  if (!existsSync(BACKEND_DIR)) {
    throw new Error(`Cannot find the backend directory under "${REPO_ROOT}".`);
  }
  if (!existsSync(PKG_LINK)) {
    throw new Error(
      "Missing backend/node_modules/@brightboost/greatwork-engine. " +
        "Run: cd backend ; npm ci",
    );
  }
  if (!existsSync(TSC_BIN)) {
    throw new Error("Missing backend TypeScript. Run: cd backend ; npm ci");
  }
  // Build shared/dist (idempotent) so nothing here reads a dist that a
  // parallel worker is midway through writing.
  execFileSync(process.execPath, [TSC_BIN, "-p", SHARED_TSCONFIG], {
    cwd: BACKEND_DIR,
    stdio: "pipe",
  });
  const canon: Canon =
    await import("@brightboost/greatwork-engine/dist/progression/stemSetIds");
  STEM_SET_1_IDS = canon.STEM_SET_1_IDS;
  STEM_SET_2_IDS = canon.STEM_SET_2_IDS;
  STEM_SET_3_IDS = canon.STEM_SET_3_IDS;
  ALL_REAL_SEEDED_IDS = [
    ...STEM_SET_1_IDS,
    ...STEM_SET_2_IDS,
    ...STEM_SET_3_IDS,
  ];
  app = (await import("../../server")).default;
}, 60_000);

const AUTH = "Bearer mock-token-for-mvp";

/** The wrong list both routes used to hardcode. */
const LEGACY_FAKE_SET_3_IDS = [
  "set3-game-1",
  "set3-game-2",
  "set3-game-3",
  "set3-game-4",
  "set3-game-5",
];

function armCompleted(activityIds: readonly string[]) {
  prismaMock.progress.findMany.mockResolvedValue(
    activityIds.map((activityId) => ({
      activityId,
      moduleSlug: `module-${activityId}`,
      timeSpentS: 120,
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    })),
  );
}

async function selectArchetype() {
  return request(app)
    .post("/api/avatar/select-archetype")
    .set("Authorization", AUTH)
    .send({ archetype: "AI" });
}

describe("POST /avatar/select-archetype — Set 3 specialization gate (#855)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Happy path for everything downstream of the gate, so a non-403 response
    // means the gate opened rather than something else failing.
    prismaMock.avatar.findUnique.mockResolvedValue({
      id: "avatar-1",
      studentId: "student-123",
      stage: "GENERAL",
      archetype: null,
      level: 3,
      xp: 300,
    });
    prismaMock.$transaction.mockImplementation((run) => run(prismaMock));
    prismaMock.avatar.createMany.mockResolvedValue({ count: 0 });
    prismaMock.avatar.updateMany.mockResolvedValue({ count: 1 });
    prismaMock.avatar.findUniqueOrThrow.mockResolvedValue({
      id: "avatar-1",
      studentId: "student-123",
      stage: "SPECIALIZED",
      archetype: "AI",
      level: 3,
    });
    prismaMock.ability.findMany.mockResolvedValue([]);
    prismaMock.unlockedAbility.findMany.mockResolvedValue([]);
  });

  // PHASE 1 — healthy: the gate opens for exactly the canonical Set 3 list.
  it("opens for a student who completed every canonical Set 3 activity ID", async () => {
    armCompleted(STEM_SET_3_IDS);

    const res = await selectArchetype();

    expect(res.status).toBe(200);
    expect(prismaMock.avatar.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ stage: "SPECIALIZED" }),
      }),
    );
  });

  // PHASE 2 — the defect: the legacy fake list must buy nothing.
  it("stays locked for a student holding only the legacy set3-game-1..5 IDs", async () => {
    armCompleted(LEGACY_FAKE_SET_3_IDS);

    const res = await selectArchetype();

    expect(res.status).toBe(403);
    expect(res.body.error).toBe("Specialization locked");
    expect(prismaMock.avatar.updateMany).not.toHaveBeenCalled();
  });

  it("is not satisfied by dropping any single canonical Set 3 ID", async () => {
    for (const missing of STEM_SET_3_IDS) {
      vi.clearAllMocks();
      prismaMock.avatar.findUnique.mockResolvedValue({
        id: "avatar-1",
        stage: "GENERAL",
        archetype: null,
        level: 3,
      });
      armCompleted(STEM_SET_3_IDS.filter((id) => id !== missing));

      const res = await selectArchetype();

      expect(res.status, `missing ${missing} must keep the gate closed`).toBe(
        403,
      );
    }
  });

  it("opens for the five released games; a specialty game cannot fill a missing slot", async () => {
    for (const missing of ["waterworks", "biome-buddy"]) {
      armCompleted([
        ...ALL_REAL_SEEDED_IDS.filter((id) => id !== missing),
        "sparbots",
        "biotrail",
        "qubit_cove",
      ]);
      expect((await selectArchetype()).status).toBe(403);
    }
    armCompleted(ALL_REAL_SEEDED_IDS);
    expect((await selectArchetype()).status).toBe(200);
  });

  it("ignores unknown/stale completion rows rather than being confused by them", async () => {
    armCompleted([
      ...STEM_SET_3_IDS,
      "set3-game-1",
      "set3-game-3",
      "lost-steps",
      "not-a-real-activity",
    ]);

    const res = await selectArchetype();

    expect(res.status).toBe(200);
  });
});

describe("GET /student/stats — specialtyProgress counts real IDs (#855)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.pulseResponse.count.mockResolvedValue(0);
    prismaMock.activity.findMany.mockResolvedValue([]);
    prismaMock.activity.count.mockResolvedValue(0);
  });

  async function getStats() {
    const res = await request(app)
      .get("/api/student/stats")
      .set("Authorization", AUTH);
    expect(res.status).toBe(200);
    return res.body.specialtyProgress;
  }

  it("counts each real seeded Set 3 activity", async () => {
    const realSet3 = [
      "track-maker",
      "great-work",
      "echo-avenue",
      "waterworks",
      "biome-buddy",
    ];
    armCompleted(realSet3);

    const progress = await getStats();

    expect(progress.set3).toEqual({
      current: realSet3.length,
      target: STEM_SET_3_IDS.length,
      complete: true,
    });
  });

  it("gives no credit for the legacy fake set3-game-1 / set3-game-3 IDs", async () => {
    armCompleted(["set3-game-1", "set3-game-3"]);

    const progress = await getStats();

    expect(progress.set3.current).toBe(0);
  });

  it("reports Set 1 and Set 2 completion from the shared canonical lists", async () => {
    armCompleted([...STEM_SET_1_IDS, ...STEM_SET_2_IDS.slice(0, 3)]);

    const progress = await getStats();

    expect(progress.set1).toEqual({
      current: STEM_SET_1_IDS.length,
      target: STEM_SET_1_IDS.length,
      complete: true,
    });
    expect(progress.set2).toEqual({
      current: 3,
      target: STEM_SET_2_IDS.length,
      complete: false,
    });
  });

  it("reaches Set 3 completion when the canonical list is finished", async () => {
    armCompleted(STEM_SET_3_IDS);

    const progress = await getStats();

    expect(progress.set3.complete).toBe(true);
  });
});
