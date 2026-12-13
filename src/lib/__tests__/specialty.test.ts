import { describe, it, expect } from "vitest";
import {
  parseSpecialtyStatus,
  BIOTRAIL_SLUG,
  SPARBOTS_SLUG,
  QUBIT_COVE_SLUG,
} from "../specialty";
import { canAccessModule, resolveModuleAccess } from "../moduleAccess";
describe("Advanced specialty policy", () => {
  it("requires the matching track even for teacher-assigned advanced content", () => {
    expect(canAccessModule({ slug: BIOTRAIL_SLUG, archetype: "BIOTECH" })).toBe(
      true,
    );
    for (const archetype of [null, "AI", "QUANTUM", "unknown"]) {
      expect(
        resolveModuleAccess({
          slug: BIOTRAIL_SLUG,
          module: { slug: BIOTRAIL_SLUG, level: "K-2", published: true },
          hiddenSlugs: new Set(),
          completedActivityIds: [],
          archetype,
          gradeBand: "k2",
          assignedModuleSlugs: [BIOTRAIL_SLUG],
        }),
      ).toEqual({ allowed: false, reason: "not_specialized" });
    }
  });
  it("requires completed SparBots for Lantern Grove, even with a teacher assignment", () => {
    const slug = "advanced-ai-lantern-grove";
    const access = (archetype: string, completedActivityIds: string[]) =>
      resolveModuleAccess({
        slug,
        module: { slug, level: "K-2", published: true },
        hiddenSlugs: new Set(),
        completedActivityIds,
        archetype,
        gradeBand: "k2",
        assignedModuleSlugs: [slug],
      });
    expect(access("AI", ["sparbots"]).allowed).toBe(true);
    expect(access("AI", [])).toEqual({
      allowed: false,
      reason: "sparbots_required",
    });
    expect(access("QUANTUM", ["sparbots"]).allowed).toBe(false);
  });
  it("opens SparBots only for AI, including assigned content", () => {
    expect(canAccessModule({ slug: SPARBOTS_SLUG, archetype: "AI" })).toBe(
      true,
    );
    for (const archetype of [null, "BIOTECH", "QUANTUM", "unknown"]) {
      expect(canAccessModule({ slug: SPARBOTS_SLUG, archetype })).toBe(false);
    }
  });
  it("opens Qubit Cove only for Quantum", () => {
    expect(
      canAccessModule({ slug: QUBIT_COVE_SLUG, archetype: "QUANTUM" }),
    ).toBe(true);
    for (const archetype of [null, "AI", "BIOTECH", "unknown"]) {
      expect(canAccessModule({ slug: QUBIT_COVE_SLUG, archetype })).toBe(false);
    }
  });
  it("rejects incomplete or malformed server state instead of granting access", () => {
    const valid = {
      unlocked: true,
      completed: 5,
      required: 5,
      specialty: "BIOTECH",
    };
    expect(parseSpecialtyStatus(valid)).toEqual({
      ...valid,
      biotrailCompleted: false,
      sparbotsCompleted: false,
    });
    for (const invalid of [
      { ...valid, completed: 4 },
      { ...valid, specialty: "ADMIN" },
      { ...valid, required: 0 },
      { ...valid, completed: 5.5 },
      null,
    ])
      expect(() => parseSpecialtyStatus(invalid)).toThrow();
  });
});
