import { describe, expect, it } from "vitest";
import {
  PATTERN_BOOK,
  walkTrack,
  starterTrack,
  DEFAULT_GRID,
} from "../trackMakerModel";
import { lengthChange, recordTrackTrial, readNotebook } from "../trackTrial";
import { measureJump } from "../biotrail/model";
import { referenceCards, evaluateClues } from "../sparbots/model";
describe("fair comparisons", () => {
  it("analyzes just the ridden path, even if unconnected pieces are on the board", () => {
    const basic = starterTrack();
    const p = PATTERN_BOOK.find((p) => p.id === "zigZag")!;
    const first = walkTrack({
      grid: DEFAULT_GRID,
      pieces: [...basic, { x: 7, y: 7, type: "straight", rot: 0 }],
    });
    const changed = walkTrack(p);
    if (!first.ok || !changed.ok) throw Error("Starter paths must be rideable");
    const a = recordTrackTrial(first.path, 1),
      b = recordTrackTrial(changed.path, 0);
    expect(a).toMatchObject({ tiles: 3, bends: 0, spinOuts: 1 });
    expect(b).toMatchObject({ tiles: 8, bends: 4 });
    expect(lengthChange(a, b)).toBe("longer");
    expect(lengthChange(b, a)).toBe("shorter");
    expect(lengthChange(a, a)).toBe("same");
    const saved = {
      baseline: a,
      comparison: { trial: b, guess: "longer" },
      guess: null,
    };
    expect(readNotebook(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
    expect(
      readNotebook({ ...saved, baseline: { ...a, tiles: -3 } }),
    ).toBeNull();
  });
  it("uses the same jump controls: spring rises higher and glide stays aloft longer", () => {
    const a = measureJump("spring"),
      b = measureJump("glide");
    expect(a.height).toBeGreaterThan(b.height);
    expect(a.time).toBeLessThan(b.time);
  });
  it("finds different useful clues on different floors without modifying training cards", () => {
    for (const floor of [0, 1] as const) {
      const cards = referenceCards(floor);
      const before = JSON.stringify(cards);
      const score = evaluateClues(cards, floor, 0);
      expect(score[floor === 0 ? "pose" : "light"]).toBe(9);
      expect(score[floor === 0 ? "light" : "pose"]).toBeLessThan(9);
      expect(JSON.stringify(cards)).toBe(before);
    }
  });
});
