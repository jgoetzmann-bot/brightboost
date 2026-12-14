/**
 * Canonical STEM set activity IDs — ONE source for the React app and the
 * Express backend (#855).
 *
 * These are **activity IDs** (`Activity.id`, e.g. `"track-maker"`), which are a
 * different naming space from module slugs (`"k2-stem-track-maker"`) and from
 * `Activity.content.gameKey` (`"track_maker"`). Progress rows store activity
 * IDs, so these are the values every set-completion check must compare against.
 *
 * Consumed by:
 *  - frontend: `src/constants/stemSets.ts` re-exports these (via `@shared/...`)
 *  - backend:  `@brightboost/greatwork-engine/dist/progression/stemSetIds`
 *              (the `file:../shared` dependency's emitted artifact)
 *
 * Pure data. No imports, no I/O — must survive both emit targets.
 */

export const RETIRED_DATA_DASH_SLUG = "g35-data-dash-sort-discover";

/** Module slugs that should NOT appear in student-facing UI. */
export const HIDDEN_MODULE_SLUGS = new Set([
  RETIRED_DATA_DASH_SLUG,
  "stem-1-intro", // Legacy "Quantum Explorers" — archived
  "k2-stem-sequencing", // "Fix the Order" / "Lost Steps" — removed from canon
]);

// ---------------------------------------------------------------------------
// Set 1 — Foundation
// ---------------------------------------------------------------------------
export const STEM_SET_1_IDS = [
  "bounce-buds",
  "gotcha-gears",
  "rhyme-ride",
  "tank-trek",
  "quantum-quest",
] as const;

export type StemSet1GameId = (typeof STEM_SET_1_IDS)[number];

// ---------------------------------------------------------------------------
// Set 2 — Exploration
// ---------------------------------------------------------------------------
export const STEM_SET_2_IDS = [
  "maze-maps",
  "move-measure",
  "sky-shield",
  "fast-lane",
  "qualify-tune-race",
] as const;

export type StemSet2GameId = (typeof STEM_SET_2_IDS)[number];

// ---------------------------------------------------------------------------
// Set 3 — Mastery
// ---------------------------------------------------------------------------
/** The five published Mastery game activities. Completing them unlocks specialty choice. */
export const STEM_SET_3_IDS = [
  "track-maker",
  "great-work",
  "echo-avenue",
  "waterworks",
  "biome-buddy",
] as const;
export type StemSet3GameId = (typeof STEM_SET_3_IDS)[number];
