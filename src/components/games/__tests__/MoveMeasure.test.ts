import { describe, expect, it } from "vitest";
import {
  buildMoveMeasureCompletionPayload,
  retryResult,
  tossScore,
  zoneScore,
} from "../MoveMeasureGame";

describe("Move, Measure & Improve helpers", () => {
  it("scores zones and tosses", () => {
    expect(zoneScore(0.35, 0.3, 0.4)).toBe(10);
    expect(zoneScore(0.9, 0.3, 0.4)).toBeLessThan(10);
    expect(tossScore(50)).toBe(10);
    expect(tossScore(0)).toBe(0);
  });

  it("builds completion payload with improvements and exit ticket", () => {
    const payload = buildMoveMeasureCompletionPayload({
      scores: { dash: 8, jump: 6, toss: 5 },
      impEvent: "jump",
      impScore: 9,
      exitAns: "correct",
    });

    expect(payload).toMatchObject({
      gameKey: "move_measure",
      total: 40,
      score: 28,
      roundsCompleted: 3,
      accuracy: 70,
      gameSpecific: { impEvent: "jump", impScore: 9, exitCorrect: true },
    });
  });
});

describe("Move, Measure & Improve — retry scoring", () => {
  const score = (before: number, after: number) =>
    buildMoveMeasureCompletionPayload({
      scores: { dash: 10, jump: 10, toss: before },
      impEvent: "toss",
      impScore: after,
      exitAns: "correct",
    }).score;

  it("values a stronger first try at the same finish (#813)", () => {
    expect(score(9, 9)).toBe(38);
    expect(score(8, 9)).toBe(37);
    expect(score(10, 10)).toBe(40);
  });

  it("never takes away points for a stronger first try or retry", () => {
    for (let first = 0; first <= 10; first++) {
      for (let retry = 0; retry <= 10; retry++) {
        const total = score(first, retry);
        if (first < 10)
          expect(score(first + 1, retry)).toBeGreaterThanOrEqual(total);
        if (retry < 10)
          expect(score(first, retry + 1)).toBeGreaterThanOrEqual(total);
        expect(total - (25 + first)).toBe(retryResult(first, retry).points);
        expect(total).toBeLessThanOrEqual(40);
      }
    }
  });

  it("does not count a retry that was never played", () => {
    expect(
      buildMoveMeasureCompletionPayload({
        scores: { dash: 0, jump: 0, toss: 0 },
        impEvent: null,
        impScore: 10,
        exitAns: null,
      }).score,
    ).toBe(0);
  });

  it("recognizes progress, consistency, and a tougher second try separately from points", () => {
    expect(retryResult(8, 9)).toEqual({ points: 4, outcome: "improved" });
    expect(retryResult(9, 9)).toEqual({ points: 4, outcome: "held" });
    expect(retryResult(10, 10)).toEqual({ points: 5, outcome: "held_ceiling" });
    expect(retryResult(10, 8)).toEqual({ points: 4, outcome: "lower" });
  });
});
