import { expect, it, describe } from "vitest";
import {
  goals,
  wheels,
  gearRounds,
  mesh,
  repairs,
  reading,
  errorFromFlag,
  scoreDistance,
  validCard,
  validMachine,
  settings,
} from "@shared/progression/workshop";
import { validateCreationContent } from "../../../../backend/src/services/creationContent";
import { GAME_SPECIFIC_SCHEMAS } from "../../../../backend/src/validation/gameSpecific";
describe("measurement experiments", () => {
  it("keeps the miss signed in metres and awards accuracy", () => {
    expect(
      [0, 50, 100].map((power) => errorFromFlag(reading("toss", power, 1), 10)),
    ).toEqual([-10, 0, 10]);
    for (const event of ["dash", "jump", "toss"] as const) {
      const values = settings.map((i) => reading(event, 55, i));
      expect(values[0]).toBeLessThan(values[1]);
      expect(values[2]).toBeGreaterThan(values[1]);
      expect(scoreDistance(event, goals[event])).toBe(10);
    }
    expect(scoreDistance("toss", 20)).toBe(0);
  });
  it("saves only closed, bounded coaching records", () => {
    const good = {
      v: 1,
      band: "k2",
      event: "dash",
      power: 60,
      setting: 2,
      thought: "farther",
    };
    expect(validCard(good)).toBe(true);
    for (const invalid of [
      { ...good, v: 2 },
      { ...good, thought: "hello" },
      { ...good, setting: 4 },
      { ...good, power: 100.1 },
      { ...good, band: "k12" },
      { ...good, name: "x" },
    ]) {
      expect(validCard(invalid)).toBe(false);
      expect(validateCreationContent("coach_card", invalid).ok).toBe(false);
    }
    expect(validateCreationContent("coach_card", good).ok).toBe(true);
  });
});
describe("gear trains", () => {
  it("reverses at each mesh and cancels the middle tooth count", () => {
    for (const middle of wheels) {
      const result = mesh([16, middle, 8]);
      expect(result[1]).toBeCloseTo(-16 / middle);
      expect(result[2]).toBeCloseTo(2);
    }
  });
  it("has seven distinct single-solution missions per band", () => {
    for (const b of ["k2", "g3_5"] as const) {
      const games = gearRounds(b);
      expect(new Set(games.map((g) => JSON.stringify(g))).size).toBe(7);
      for (const g of games) expect(repairs(g)).toHaveLength(1);
    }
  });
  it("rejects impossible, already solved and over-specified challenges", () => {
    const good = { v: 1, band: "g3_5", drive: 16, goal: 2, fault: 12, fix: 8 };
    expect(validMachine(good)).toBe(true);
    expect(
      validateCreationContent("gear_pair", { ...good, fix: null }).ok,
    ).toBe(true);
    for (const bad of [
      { ...good, goal: 3 },
      { ...good, drive: 8 },
      { ...good, fault: 8 },
      { ...good, fix: 12 },
      { ...good, fix: 10 },
      { ...good, name: "" },
    ]) {
      expect(validMachine(bad)).toBe(false);
      expect(validateCreationContent("gear_pair", bad).ok).toBe(false);
    }
  });
  it("accepts versioned repairs and prior catch results, rejects arbitrary versions", () => {
    const base = { attempts: 7, correctCount: 7, requiredRounds: 7 };
    const schema = GAME_SPECIFIC_SCHEMAS.gotcha_gears_unity;
    expect(schema.safeParse(base).success).toBe(true);
    expect(schema.safeParse({ ...base, v: 2 }).success).toBe(true);
    expect(schema.safeParse({ ...base, v: 9 }).success).toBe(false);
  });
});
