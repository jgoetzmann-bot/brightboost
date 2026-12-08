/**
 * #855 root-cause guard.
 *
 * The defect was not "two lists disagree" in the abstract — it was that a
 * required set ID (`set3-game-1`, `set3-game-3`) corresponded to no seeded
 * activity at all, so the gate that required it could never open. Nothing
 * checked that, because the list and the seed live in different trees.
 *
 * All fifteen canonical games must now have real curriculum activities.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  STEM_SET_1_IDS,
  STEM_SET_2_IDS,
  STEM_SET_3_IDS,
} from "@shared/progression/stemSetIds";

// Dual seed trees (docs/agents/rules/30-database.md) — both must agree.
const SEED_FILES = [
  path.resolve(process.cwd(), "prisma/seed.cjs"),
  path.resolve(process.cwd(), "backend/prisma/seed.cjs"),
];

function seededActivityIds(seedPath: string): Set<string> {
  const source = [
    seedPath,
    path.join(path.dirname(seedPath), "seedGreatWork.cjs"),
    path.join(path.dirname(seedPath), "seedMasteryLabs.cjs"),
  ]
    .map((file) => readFileSync(file, "utf8"))
    .join("\n");
  const ids = new Set<string>();
  const pattern = /"?activityId"?:\s*"([^"]+)"/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(source)) !== null) ids.add(match[1]);
  return ids;
}

const CANONICAL_IDS = [
  ...STEM_SET_1_IDS,
  ...STEM_SET_2_IDS,
  ...STEM_SET_3_IDS,
] as readonly string[];

describe.each(SEED_FILES)("canonical set IDs vs %s", (seedPath) => {
  const seeded = seededActivityIds(seedPath);

  it("parses a non-trivial set of seeded activity IDs", () => {
    // Guard the guard: a regex that matched nothing would make every
    // assertion below vacuous.
    expect(seeded.size).toBeGreaterThanOrEqual(CANONICAL_IDS.length);
  });

  it("seeds every canonical set activity", () => {
    const missing = CANONICAL_IDS.filter((id) => !seeded.has(id));
    expect(missing).toEqual([]);
  });
});
