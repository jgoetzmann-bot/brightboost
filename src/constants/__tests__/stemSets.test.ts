import { describe, expect, it } from "vitest";
import {
  STEM_SET_3_MODULE_SLUGS,
  HIDDEN_MODULE_SLUGS,
  STEM_SET_1_IDS,
  STEM_SET_2_IDS,
  STEM_SET_3_IDS,
  isSet1Complete,
  isSet2Locked,
  isSet3Locked,
} from "../stemSets";
import * as sharedSetIds from "@shared/progression/stemSetIds";

describe("STEM set canon and gating", () => {
  // #855: the backend reads shared/progression/stemSetIds directly. If
  // stemSets.ts ever re-declares its own arrays, the two sides can drift again
  // and the specialization gate silently stops matching the frontend meter.
  it("serves the shared canonical arrays rather than a second copy", () => {
    expect(STEM_SET_1_IDS).toEqual(sharedSetIds.STEM_SET_1_IDS);
    expect(STEM_SET_2_IDS).toEqual(sharedSetIds.STEM_SET_2_IDS);
    expect(STEM_SET_3_IDS).toEqual(sharedSetIds.STEM_SET_3_IDS);
  });

  it("has exactly 5 canonical Set 1 activity IDs", () => {
    expect(STEM_SET_1_IDS.length).toBe(5);
    expect(STEM_SET_1_IDS).toEqual([
      "bounce-buds",
      "gotcha-gears",
      "rhyme-ride",
      "tank-trek",
      "quantum-quest",
    ]);
  });

  it("has exactly 5 canonical Set 2 activity IDs", () => {
    expect(STEM_SET_2_IDS.length).toBe(5);
    expect(STEM_SET_2_IDS).toEqual([
      "maze-maps",
      "move-measure",
      "sky-shield",
      "fast-lane",
      "qualify-tune-race",
    ]);
  });

  it("publishes five real Mastery games and keeps specialty games out of the core", () => {
    const games = [
      "track-maker",
      "great-work",
      "echo-avenue",
      "waterworks",
      "biome-buddy",
    ];
    expect(STEM_SET_3_IDS).toEqual(games);
    expect(STEM_SET_3_MODULE_SLUGS).toEqual(games.map((id) => "k2-stem-" + id));
    expect(
      STEM_SET_3_MODULE_SLUGS.filter((slug) => HIDDEN_MODULE_SLUGS.has(slug)),
    ).toEqual([]);
  });

  it("returns false for Set 1 completion when only 4 canonical activities are completed", () => {
    expect(
      isSet1Complete([
        "bounce-buds",
        "gotcha-gears",
        "rhyme-ride",
        "tank-trek",
      ]),
    ).toBe(false);
  });

  it("returns true for Set 1 completion only when all 5 canonical activities are completed", () => {
    expect(
      isSet1Complete([
        "bounce-buds",
        "gotcha-gears",
        "rhyme-ride",
        "tank-trek",
        "quantum-quest",
      ]),
    ).toBe(true);
  });

  it("keeps Set 2 locked before all 5 canonical Set 1 completions", () => {
    expect(
      isSet2Locked(["bounce-buds", "gotcha-gears", "rhyme-ride", "tank-trek"]),
    ).toBe(true);
  });

  it("unlocks Set 2 after all 5 canonical Set 1 completions", () => {
    expect(
      isSet2Locked([
        "bounce-buds",
        "gotcha-gears",
        "rhyme-ride",
        "tank-trek",
        "quantum-quest",
      ]),
    ).toBe(false);
  });

  it("does not let legacy lost-steps substitute for canonical Set 1 completion", () => {
    expect(
      isSet2Locked([
        "bounce-buds",
        "gotcha-gears",
        "rhyme-ride",
        "tank-trek",
        "lost-steps",
      ]),
    ).toBe(true);
  });

  it("unlocks Set 3 only after every canonical Set 2 activity is complete", () => {
    expect(isSet3Locked(STEM_SET_2_IDS.slice(0, 4))).toBe(true);
    expect(isSet3Locked([...STEM_SET_2_IDS])).toBe(false);
  });
});
