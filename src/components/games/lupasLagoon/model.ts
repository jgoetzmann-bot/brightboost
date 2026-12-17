import { z } from "zod";
import { LAGOON_GAME_KEY } from "@shared/progression/advanced";
import {
  LAGOON_REFLECTIONS,
  decodePath,
  encodePath,
  grants,
  outcomesOf,
  sendBead,
  stonesOf,
  trailFor,
  type BeadRun,
  type Bit,
  type LagoonBand,
  type LagoonEvidence,
  type Outcomes,
  type Slot,
  type Station,
  type Stone,
} from "@shared/progression/lagoon";
import {
  PLACES,
  PLACE_ORDER,
  SHELLS,
  START,
  same,
  walkable,
  type PlaceId,
  type Tile,
} from "./world";

export * from "@shared/progression/lagoon";

/** Beads kept in one tally. A longer run adds no new information for this model. */
export const MAX_TALLY = 24;
/** Fresh beads to send before Lupa asks what the path can show. */
export const MIN_BEADS: Record<LagoonBand, number> = { k2: 3, g3_5: 8 };
export const MAX_SENT = 9999;
export const MAX_WAYS = 40;
export const VERBS = ["try", "notice", "change", "keep", "back"] as const;
export type Verb = (typeof VERBS)[number];
export const NAME_KIT = 6;
/** Evidence a grades 3–5 learner can point to when defending a claim. */
export const WHYS = ["sawBoth", "stones", "open"] as const;
export type Why = (typeof WHYS)[number];

const code = z.string().regex(/^[FSP_]{1,4}$/);
const bits = z.string().regex(/^[01]{0,24}$/);
const seen = z.enum(["zero", "one", "both"]);
const count = (max: number) => z.number().int().min(0).max(max);
const trial = z.object({ path: code, bits }).strict();
const stop = z
  .object({
    now: trial,
    kept: trial.nullable(),
    /** The experiment before an unsent change, so the change can be taken back. */
    undo: trial.nullable(),
    /** Slots changed since the last bead, and the slot changed last. */
    edits: count(4),
    last: count(3).nullable(),
    /** Grades 3–5: the forecast made before the first bead of this path. */
    bet: seen.nullable(),
    guess: seen.nullable(),
    /** Grades 3–5: the evidence chosen to defend the claim. */
    why: z.enum(WHYS).nullable(),
    solved: z.array(code.nullable()).min(1).max(3),
  })
  .strict();
const schema = z
  .object({
    v: z.literal(1),
    seed: z.number().int().min(0).max(4294967295),
    sent: count(MAX_SENT),
    where: z.tuple([count(10), count(8)]),
    stops: z.array(stop).length(7),
    bond: z
      .object({
        try: count(999),
        notice: count(999),
        change: count(999),
        keep: count(999),
        back: count(999),
      })
      .strict(),
    asked: z.object({ wait: count(99), peek: count(99) }).strict(),
    ways: z.array(z.string().regex(/^[a-z]{4,7}:[FSP]{0,4}$/)).max(MAX_WAYS),
    shells: z.array(count(SHELLS.length - 1)).max(SHELLS.length),
    made: z
      .object({
        name: z.tuple([count(NAME_KIT - 1), count(NAME_KIT - 1)]),
        start: z.union([z.literal(0), z.literal(1)]),
        first: code,
        latest: code,
      })
      .strict()
      .nullable(),
    reflection: z.enum(LAGOON_REFLECTIONS).nullable(),
    changed: count(9999),
    credited: z.boolean(),
  })
  .strict();
export type Draft = z.infer<typeof schema>;
export type Stop = Draft["stops"][number];
export type Trial = Stop["now"];

/** Station order follows the map order, so index i is PLACE_ORDER[i]. */
export const stationsFor = (band: LagoonBand): Station[] => trailFor(band);
export const indexOf = (place: PlaceId) => PLACE_ORDER.indexOf(place);

export function fresh(band: LagoonBand, seed: number): Draft {
  return {
    v: 1,
    seed: seed >>> 0,
    sent: 0,
    where: [START[0], START[1]],
    stops: stationsFor(band).map((station) => ({
      now: { path: station.example, bits: "" },
      kept: null,
      undo: null,
      edits: 0,
      last: null,
      bet: null,
      guess: null,
      why: null,
      solved: station.targets.map(() => null),
    })),
    bond: { try: 0, notice: 0, change: 0, keep: 0, back: 0 },
    asked: { wait: 0, peek: 0 },
    ways: [],
    shells: [],
    made: null,
    reflection: null,
    changed: 0,
    credited: false,
  };
}

/** A seed for a new trail. Stored with the draft so the trail replays. */
export function newSeed(): number {
  try {
    return crypto.getRandomValues(new Uint32Array(1))[0];
  } catch {
    return (Date.now() ^ 0x5bd1e995) >>> 0;
  }
}

export const donePlaces = (draft: Draft): Set<PlaceId> =>
  new Set(
    PLACE_ORDER.filter((_, i) => draft.stops[i].solved.every((path) => path)),
  );
export const trailDone = (draft: Draft) =>
  donePlaces(draft).size === PLACE_ORDER.length;

export function parse(raw: string | null, band: LagoonBand): Draft | null {
  if (!raw || raw.length > 8192) return null;
  try {
    const draft = schema.parse(JSON.parse(raw));
    const stations = stationsFor(band);
    const sound = draft.stops.every((stop, i) => {
      const station = stations[i];
      const fits = (t: Trial | null) =>
        !t || decodePath(t.path)?.length === station.slots;
      return (
        fits(stop.now) &&
        fits(stop.kept) &&
        fits(stop.undo) &&
        stop.solved.length === station.targets.length &&
        stop.solved.every(
          (path, j) => !path || grants(station, station.targets[j], path),
        )
      );
    });
    if (!sound) return null;
    const done = donePlaces(draft);
    // A place cannot be finished before the places that open it.
    if (
      PLACE_ORDER.some(
        (id, i) =>
          draft.stops[i].solved.some((path) => path) &&
          !walkable(PLACES[id], done),
      )
    )
      return null;
    if ((draft.reflection || draft.credited) && !trailDone(draft)) return null;
    if (new Set(draft.shells).size !== draft.shells.length) return null;
    return walkable(draft.where, done)
      ? draft
      : { ...draft, where: [START[0], START[1]] };
  } catch {
    return null;
  }
}

export function storageKey(scope: string, band: LagoonBand) {
  return (
    "brightboost:lupas-lagoon:v1:" +
    (band === "g3_5" ? "g35:" : "k2:") +
    encodeURIComponent(scope)
  );
}

const bump = (n: number, max: number) => Math.min(max, n + 1);
const withStop = (draft: Draft, i: number, stop: Stop): Draft => ({
  ...draft,
  stops: draft.stops.map((old, j) => (j === i ? stop : old)),
});
const praise = (draft: Draft, verb: Verb): Draft => ({
  ...draft,
  bond: { ...draft.bond, [verb]: bump(draft.bond[verb], 999) },
});

/** How many more of this stone the path may take at this place. */
export function left(
  station: Pick<Station, "tray" | "exact" | "slots">,
  path: readonly Slot[],
  stone: Stone,
) {
  const used = path.filter((slot) => slot === stone).length;
  if (!station.tray.includes(stone)) return 0;
  const limit = station.exact
    ? station.exact.filter((s) => s === stone).length
    : station.slots;
  return Math.max(0, limit - used);
}

/** K–2 changes one slot, then sends a bead. Older learners may change more. */
export function mayEdit(stop: Stop, band: LagoonBand, slot?: number) {
  return band === "g3_5" || stop.edits === 0 || stop.last === slot;
}

const edited = (stop: Stop, path: Slot[], slot: number | null): Stop => ({
  ...stop,
  now: { path: encodePath(path), bits: "" },
  undo: stop.undo ?? { ...stop.now },
  edits:
    stop.last !== null && stop.last === slot ? stop.edits : bump(stop.edits, 4),
  last: slot,
  bet: null,
  guess: null,
  why: null,
});

/** Put a stone in a slot, or take it out with null. The old tally belongs to the old path. */
export function place(
  draft: Draft,
  band: LagoonBand,
  i: number,
  slot: number,
  stone: Slot,
): Draft {
  const station = stationsFor(band)[i];
  const stop = draft.stops[i];
  const path = decodePath(stop.now.path);
  if (!path || slot < 0 || slot >= station.slots) return draft;
  if (path[slot] === stone || !mayEdit(stop, band, slot)) return draft;
  const without = path.map((s, j) => (j === slot ? null : s));
  if (stone && left(station, without, stone) === 0) return draft;
  without[slot] = stone;
  return withStop(draft, i, edited(stop, without, slot));
}

/** Swap two slots. Counts as one change, so K–2 can reorder a path. */
export function swap(
  draft: Draft,
  band: LagoonBand,
  i: number,
  a: number,
  b: number,
): Draft {
  const stop = draft.stops[i];
  const path = decodePath(stop.now.path);
  if (!path || a === b || !mayEdit(stop, band)) return draft;
  if (a < 0 || b < 0 || a >= path.length || b >= path.length) return draft;
  if (path[a] === path[b]) return draft;
  [path[a], path[b]] = [path[b], path[a]];
  return withStop(draft, i, edited(stop, path, null));
}

/** Take back every change made since the last bead. The earlier tally returns with it. */
export function undo(draft: Draft, i: number): Draft {
  const stop = draft.stops[i];
  if (!stop.undo) return draft;
  return withStop(draft, i, {
    ...stop,
    now: stop.undo,
    undo: null,
    edits: 0,
    last: null,
    bet: null,
    guess: null,
    why: null,
  });
}

export type Sent = { draft: Draft; run: BeadRun };

/** Send one fresh bead. The path and every earlier reading stay as they were. */
export function send(draft: Draft, band: LagoonBand, i: number): Sent | null {
  const station = stationsFor(band)[i];
  const stop = draft.stops[i];
  const path = decodePath(stop.now.path);
  if (!path || stop.now.bits.length >= MAX_TALLY || draft.sent >= MAX_SENT)
    return null;
  if (band === "g3_5" && !stop.bet) return null;
  const run = sendBead(station.start, path, draft.seed, draft.sent);
  const first = !stop.now.bits.length;
  let next: Draft = {
    ...withStop(draft, i, {
      ...stop,
      now: { ...stop.now, bits: stop.now.bits + run.result },
      undo: null,
      edits: 0,
      last: null,
    }),
    sent: draft.sent + 1,
    changed: Math.min(9999, draft.changed + (stop.edits > 0 ? 1 : 0)),
  };
  if (first) next = praise(next, "try");
  if (first && stop.edits === 1) next = praise(next, "change");
  return { draft: next, run };
}

/** Grades 3–5 forecast what a path can show before its first bead. */
export function bet(draft: Draft, i: number, answer: Outcomes): Draft {
  const stop = draft.stops[i];
  return stop.now.bits.length
    ? draft
    : withStop(draft, i, { ...stop, bet: answer });
}

export const tally = (t: Trial) => {
  const ones = [...t.bits].filter((b) => b === "1").length;
  return { zeros: t.bits.length - ones, ones, total: t.bits.length };
};
export const shown = (t: Trial): Outcomes | null => {
  const { zeros, ones } = tally(t);
  return zeros && ones ? "both" : ones ? "one" : zeros ? "zero" : null;
};
export const can = (station: Station, t: Trial): Outcomes =>
  outcomesOf(station.start, decodePath(t.path) ?? []);

/** Record what the learner says the path can show. Wrong answers change nothing else. */
export function guess(draft: Draft, i: number, answer: Outcomes): Draft {
  const stop = draft.stops[i];
  const first = stop.guess === null;
  const next = withStop(draft, i, { ...stop, guess: answer, why: null });
  return first ? praise(next, "notice") : next;
}

/** Is this piece of evidence true here, and does it support the claim? */
export function supports(station: Station, stop: Stop, why: Why) {
  const truth = can(station, stop.now);
  return why === "sawBoth"
    ? shown(stop.now) === "both"
    : why === "stones"
      ? truth !== "both"
      : truth === "both";
}
export function defend(draft: Draft, i: number, why: Why): Draft {
  return withStop(draft, i, { ...draft.stops[i], why });
}

/** The first unanswered wish this path grants, or -1. */
export function grantedWish(station: Station, stop: Stop) {
  return station.targets.findIndex(
    (target, j) => !stop.solved[j] && grants(station, target, stop.now.path),
  );
}

/** The claim is right, and in grades 3–5 it is defended with evidence that holds. */
export function claimHolds(station: Station, stop: Stop, band: LagoonBand) {
  if (stop.now.bits.length < MIN_BEADS[band]) return false;
  if (stop.guess !== can(station, stop.now)) return false;
  return band === "k2" || (!!stop.why && supports(station, stop, stop.why));
}

/**
 * A wish is answered by the path together with a correct statement of what
 * the path can show. Readings never decide it, so a run of matching beads
 * cannot block or grant anything.
 */
export function settle(draft: Draft, band: LagoonBand, i: number): Draft {
  const station = stationsFor(band)[i];
  const stop = draft.stops[i];
  if (!claimHolds(station, stop, band)) return draft;
  const j = grantedWish(station, stop);
  if (j < 0)
    return station.targets.some((target) =>
      grants(station, target, stop.now.path),
    )
      ? addWay(draft, station, stop.now.path)
      : draft;
  const solved = stop.solved.map((old, k) => (k === j ? stop.now.path : old));
  return addWay(
    withStop(draft, i, { ...stop, solved }),
    station,
    stop.now.path,
  );
}

function addWay(draft: Draft, station: Station, path: string): Draft {
  const way = station.id + ":" + stonesOf(path);
  if (draft.ways.includes(way) || draft.ways.length >= MAX_WAYS) return draft;
  return { ...draft, ways: [...draft.ways, way] };
}

export function keep(draft: Draft, i: number): Draft {
  const stop = draft.stops[i];
  return praise(withStop(draft, i, { ...stop, kept: { ...stop.now } }), "keep");
}

/** Trade places with the kept path. Nothing is lost, so it can be undone. */
export function goBack(draft: Draft, i: number): Draft {
  const stop = draft.stops[i];
  if (!stop.kept) return draft;
  return praise(
    withStop(draft, i, {
      ...stop,
      now: { ...stop.kept },
      kept: { ...stop.now },
      undo: null,
      edits: 0,
      last: null,
      bet: null,
      guess: null,
      why: null,
    }),
    "back",
  );
}

/** Return a place to its pictured starting path. */
export function restart(draft: Draft, band: LagoonBand, i: number): Draft {
  const stop = draft.stops[i];
  return withStop(draft, i, {
    ...stop,
    now: { path: stationsFor(band)[i].example, bits: "" },
    undo: null,
    edits: 0,
    last: null,
    bet: null,
    guess: null,
    why: null,
  });
}

export function walk(draft: Draft, to: Tile): Draft {
  if (same(draft.where, to) || !walkable(to, donePlaces(draft))) return draft;
  const shell = SHELLS.findIndex((tile) => same(tile, to));
  return {
    ...draft,
    where: [to[0], to[1]],
    shells:
      shell >= 0 && !draft.shells.includes(shell)
        ? [...draft.shells, shell]
        : draft.shells,
  };
}

/** How well Lupa knows the learner: one charm for each kind of move they have made. */
export const charms = (draft: Draft): Verb[] =>
  VERBS.filter((verb) => draft.bond[verb] > 0);
export type Mood = "patient" | "curious" | "easy";
export const temper = (draft: Draft): Mood =>
  draft.asked.wait > draft.asked.peek
    ? "patient"
    : draft.asked.peek > draft.asked.wait
      ? "curious"
      : "easy";
export function answerLupa(draft: Draft, reply: "wait" | "peek"): Draft {
  return {
    ...draft,
    asked: { ...draft.asked, [reply]: bump(draft.asked[reply], 99) },
  };
}

export type Wonder =
  | "bet"
  | "send"
  | "more"
  | "streak"
  | "ask"
  | "why"
  | "retry"
  | "retryStones"
  | "retrySeen"
  | "retryWhy"
  | "twoChanged"
  | "changed"
  | "sameEnding"
  | "notYet"
  | "needStone"
  | "useAll"
  | "granted"
  | "another"
  | "full";

/**
 * What Lupa wonders next. It reads only the path, the tally and the last
 * change, so the same experiment always draws the same suggestion. At the
 * Far Light she names the step and keeps her ideas to herself.
 */
export function wonder(
  draft: Draft,
  band: LagoonBand,
  i: number,
  independent = false,
): Wonder {
  const station = stationsFor(band)[i];
  const stop = draft.stops[i];
  const { total } = tally(stop.now);
  const truth = can(station, stop.now);
  const open = stop.solved.some((path) => !path);
  if (!total) {
    if (band === "g3_5" && !stop.bet) return "bet";
    return stop.edits > 1 && !independent ? "twoChanged" : "send";
  }
  if (total < MIN_BEADS[band]) return "more";
  if (stop.guess === null)
    return truth === "both" && shown(stop.now) !== "both" && !independent
      ? "streak"
      : "ask";
  if (stop.guess !== truth) {
    if (independent) return "retry";
    return truth === "both" && total < MAX_TALLY ? "retrySeen" : "retryStones";
  }
  if (band === "g3_5") {
    if (!stop.why) return "why";
    if (!supports(station, stop, stop.why)) return "retryWhy";
  }
  if (!open) return "another";
  if (grantedWish(station, stop) >= 0) return "granted";
  if (independent) return "notYet";
  const path = decodePath(stop.now.path) ?? [];
  const wanted = station.targets.filter((_, j) => !stop.solved[j]);
  if (station.exact && path.some((slot) => !slot)) return "useAll";
  if (
    wanted.every((target) =>
      target.need?.some((stone) => !path.includes(stone)),
    )
  )
    return "needStone";
  if (stop.kept && stop.kept.path !== stop.now.path)
    return can(station, stop.kept) === truth ? "sameEnding" : "changed";
  return total >= MAX_TALLY ? "full" : "notYet";
}

/** Bounded, closed completion evidence. Null until every wish and the reflection are in. */
export function evidence(
  draft: Draft,
  band: LagoonBand,
): LagoonEvidence | null {
  const solved = draft.stops.flatMap((stop) => stop.solved);
  if (!draft.reflection || solved.some((path) => !path)) return null;
  return {
    v: 1,
    band,
    solved: solved as string[],
    kept: Math.min(999, draft.bond.keep),
    changed: draft.changed,
    ways: draft.ways.length,
    reflection: draft.reflection,
  };
}

export function finishResult(draft: Draft, band: LagoonBand) {
  const proof = evidence(draft, band);
  if (!proof) return null;
  return {
    gameKey: LAGOON_GAME_KEY,
    score: 1,
    total: 1,
    streakMax: 0,
    roundsCompleted: PLACE_ORDER.length,
    gameSpecific: proof,
  };
}

/** The learner's own trail for the open tide: a named path and its latest revision. */
export function make(draft: Draft, made: NonNullable<Draft["made"]>): Draft {
  return { ...draft, made };
}
export function revise(draft: Draft, latest: string): Draft {
  if (!draft.made || draft.made.latest === latest) return draft;
  return {
    ...draft,
    made: { ...draft.made, latest },
    changed: Math.min(9999, draft.changed + 1),
  };
}
export type { Bit, LagoonBand, Outcomes, Slot, Station, Stone, PlaceId, Tile };
