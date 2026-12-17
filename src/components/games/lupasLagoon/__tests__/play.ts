/** Test helpers: play Lupa's Lagoon through the model, the way the screens do. */
import { expect } from "vitest";
import {
  MIN_BEADS,
  bet,
  can,
  decodePath,
  defend,
  fresh,
  guess,
  place,
  restart,
  send,
  settle,
  stationsFor,
  swap,
  type Draft,
  type LagoonBand,
} from "../model";

const path = (code: string) => decodePath(code)!;

/** Play one place to the end with the given paths, one per wish. */
export function finishPlace(
  draft: Draft,
  band: LagoonBand,
  i: number,
  codes: string[],
): Draft {
  const station = stationsFor(band)[i];
  for (const code of codes) {
    draft = restart(draft, band, i);
    // Rebuild slot by slot. K–2 sends a bead between changes.
    const want = path(code);
    for (let slot = 0; slot < station.slots; slot++) {
      const now = path(draft.stops[i].now.path);
      if (now[slot] === want[slot]) continue;
      if (draft.stops[i].edits > 0) {
        if (band === "g3_5") draft = bet(draft, i, "both");
        draft = send(draft, band, i)!.draft;
      }
      if (station.exact) {
        // A fixed set of stones is reordered, never added to.
        const from = now.findIndex((s, k) => k > slot && s === want[slot]);
        draft = swap(draft, band, i, slot, from);
        continue;
      }
      draft = place(draft, band, i, slot, want[slot]);
    }
    expect(draft.stops[i].now.path).toBe(code);
    const truth = can(station, draft.stops[i].now);
    if (band === "g3_5") draft = bet(draft, i, truth);
    while (draft.stops[i].now.bits.length < MIN_BEADS[band])
      draft = send(draft, band, i)!.draft;
    draft = guess(draft, i, truth);
    if (band === "g3_5")
      draft = defend(draft, i, truth === "both" ? "open" : "stones");
    draft = settle(draft, band, i);
  }
  return draft;
}

export const SOLUTIONS: Record<LagoonBand, string[][]> = {
  k2: [
    ["F"],
    ["F__"],
    ["S_"],
    ["SS_"],
    ["SPS"],
    ["SSF", "SFS"],
    ["F__", "S__"],
  ],
  g3_5: [
    ["F"],
    ["FFF"],
    ["FS"],
    ["SFS"],
    ["PS_"],
    ["FSS", "SFS"],
    ["SSF", "SP_", "SFS"],
  ],
};
export function playTrail(band: LagoonBand, seed = 7): Draft {
  let draft = fresh(band, seed);
  SOLUTIONS[band].forEach((codes, i) => {
    draft = finishPlace(draft, band, i, codes);
  });
  return draft;
}
