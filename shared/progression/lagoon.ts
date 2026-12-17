/**
 * Lupa's Lagoon: the one-qubit path model shared by the game and the progress
 * writer. Pure data and arithmetic. No imports, no I/O.
 *
 * A bead is a freshly prepared qubit. A path is an ordered row of stones.
 * Flip is X, Swirl is H and Peek is a standard-basis measurement part-way
 * along the path. Lupa reads every bead once more at the end.
 *
 * The game only ever reaches four states, written here up to a global phase:
 * |0>, |1>, |+> and |->. X and H map that set to itself, so the table below is
 * exact for these paths. `amplitudes` keeps the ordinary two-number state
 * vector alongside it and the tests hold the two in agreement.
 */
export const LAGOON_MODEL_VERSION = 1;
export const STONES = ["flip", "swirl", "peek"] as const;
export type Stone = (typeof STONES)[number];
export type Slot = Stone | null;
export type Bit = 0 | 1;
export type Bead = "zero" | "one" | "plus" | "minus";
/** What a path can show. The names match Qubit Cove's beacons. */
export type Outcomes = "zero" | "one" | "both";
export type LagoonBand = "k2" | "g3_5";

/** A bead draws at most once per slot and once more for the end reading. */
export const MAX_SLOTS = 4;

const FLIP: Record<Bead, Bead> = {
  zero: "one",
  one: "zero",
  plus: "plus",
  minus: "minus",
};
const SWIRL: Record<Bead, Bead> = {
  zero: "plus",
  one: "minus",
  plus: "zero",
  minus: "one",
};
const SETTLED: Record<Bit, Bead> = { 0: "zero", 1: "one" };

/** One stone's effect on a bead that is not being looked at. */
export function turn(bead: Bead, stone: "flip" | "swirl"): Bead {
  return stone === "flip" ? FLIP[bead] : SWIRL[bead];
}

/** The same four states as real amplitude pairs [amplitude of 0, amplitude of 1]. */
export function amplitudes(bead: Bead): [number, number] {
  const r = Math.SQRT1_2;
  return bead === "zero"
    ? [1, 0]
    : bead === "one"
      ? [0, 1]
      : bead === "plus"
        ? [r, r]
        : [r, -r];
}

/** Matrix form of a stone on an amplitude pair. Used to check the table. */
export function applyMatrix(
  [a, b]: [number, number],
  stone: "flip" | "swirl",
): [number, number] {
  const r = Math.SQRT1_2;
  return stone === "flip" ? [b, a] : [r * (a + b), r * (a - b)];
}

/** Born rule for these states: the chance that a reading shows 1. */
export function chanceOfOneNow(bead: Bead): number {
  return bead === "zero" ? 0 : bead === "one" ? 1 : 0.5;
}

/**
 * Exact chance that the end reading is 1. A Peek on a swirled bead splits the
 * run into two equally likely settled beads, so the sum stays exact in
 * binary fractions.
 */
export function chanceOfOne(start: Bit, path: readonly Slot[]): number {
  let branches: Array<[Bead, number]> = [[SETTLED[start], 1]];
  for (const stone of path) {
    if (!stone) continue;
    const next: Array<[Bead, number]> = [];
    for (const [bead, weight] of branches) {
      if (stone !== "peek") {
        next.push([turn(bead, stone), weight]);
        continue;
      }
      const one = chanceOfOneNow(bead);
      if (one < 1) next.push(["zero", weight * (1 - one)]);
      if (one > 0) next.push(["one", weight * one]);
    }
    branches = next;
  }
  return branches.reduce(
    (sum, [bead, weight]) => sum + weight * chanceOfOneNow(bead),
    0,
  );
}

export function outcomesOf(start: Bit, path: readonly Slot[]): Outcomes {
  const one = chanceOfOne(start, path);
  return one === 0 ? "zero" : one === 1 ? "one" : "both";
}

/**
 * Seeded variation, version 1. The same seed, bead number and step always
 * give the same value in [0, 1), so a saved trail replays and tests can pin
 * it. Nothing here reads a clock or Math.random.
 */
export function lagoonDraw(seed: number, bead: number, step: number): number {
  let x =
    (seed >>> 0) ^
    Math.imul((bead + 1) >>> 0, 0x9e3779b1) ^
    Math.imul((step + 1) >>> 0, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
  x ^= x >>> 15;
  return (x >>> 0) / 4294967296;
}

export type BeadRun = {
  /** The bead after each slot, in slot order. Empty slots repeat the last state. */
  trace: Bead[];
  /** What Lupa saw at each slot that held a Peek stone; null elsewhere. */
  peeks: Array<Bit | null>;
  result: Bit;
};

/** Send one fresh bead down a path. `bead` is the learner's running bead count. */
export function sendBead(
  start: Bit,
  path: readonly Slot[],
  seed: number,
  bead: number,
): BeadRun {
  const read = (state: Bead, step: number): Bit => {
    const one = chanceOfOneNow(state);
    if (one === 0 || one === 1) return one;
    return lagoonDraw(seed, bead, step) < 0.5 ? 0 : 1;
  };
  let state = SETTLED[start];
  const trace: Bead[] = [];
  const peeks: Array<Bit | null> = [];
  path.forEach((stone, step) => {
    let seen: Bit | null = null;
    if (stone === "peek") {
      seen = read(state, step);
      state = SETTLED[seen];
    } else if (stone) state = turn(state, stone);
    trace.push(state);
    peeks.push(seen);
  });
  return { trace, peeks, result: read(state, MAX_SLOTS) };
}

/** F, S and P in slot order, with "_" for an empty slot. */
export function encodePath(path: readonly Slot[]): string {
  return path
    .map((stone) =>
      stone === "flip"
        ? "F"
        : stone === "swirl"
          ? "S"
          : stone === "peek"
            ? "P"
            : "_",
    )
    .join("");
}

export function decodePath(code: string): Slot[] | null {
  if (typeof code !== "string" || !/^[FSP_]{0,4}$/.test(code)) return null;
  return [...code].map((c) =>
    c === "F" ? "flip" : c === "S" ? "swirl" : c === "P" ? "peek" : null,
  );
}

/** A path with its empty slots removed. Two layouts with the same stones in the same order match. */
export const stonesOf = (code: string) => code.replace(/_/g, "");

export type Target = {
  want: Outcomes;
  /** Stones that must each appear at least once. */
  need?: readonly Stone[];
};
export type Station = {
  id: string;
  start: Bit;
  slots: number;
  /** The stones this place offers. */
  tray: readonly Stone[];
  /** The pictured starting path. */
  example: string;
  /** When set, every stone in this list must be used exactly this often. */
  exact?: readonly Stone[];
  targets: readonly Target[];
};

/** The trail in teaching order. The last entry is the independent challenge. */
export const TRAIL: readonly Station[] = [
  {
    id: "landing",
    start: 0,
    slots: 1,
    tray: ["flip"],
    example: "_",
    targets: [{ want: "one" }],
  },
  {
    id: "falls",
    start: 0,
    slots: 3,
    tray: ["flip"],
    example: "FF_",
    targets: [{ want: "one" }],
  },
  {
    id: "sands",
    start: 0,
    slots: 2,
    tray: ["swirl", "flip"],
    example: "__",
    targets: [{ want: "both" }],
  },
  {
    id: "pool",
    start: 0,
    slots: 3,
    tray: ["swirl", "flip"],
    example: "S__",
    targets: [{ want: "zero", need: ["swirl"] }],
  },
  {
    id: "point",
    start: 0,
    slots: 3,
    tray: ["swirl", "peek", "flip"],
    example: "S_S",
    targets: [{ want: "both", need: ["peek"] }],
  },
  {
    id: "bridge",
    start: 0,
    slots: 3,
    tray: ["swirl", "flip"],
    example: "SSF",
    exact: ["swirl", "swirl", "flip"],
    targets: [{ want: "one" }, { want: "zero" }],
  },
];

/** Far Light beads start as 1, a setup the trail never used. */
export const FAR_LIGHT: Record<LagoonBand, Station> = {
  k2: {
    id: "light",
    start: 1,
    slots: 3,
    tray: ["flip", "swirl"],
    example: "___",
    targets: [{ want: "zero" }, { want: "both" }],
  },
  g3_5: {
    id: "light",
    start: 1,
    slots: 3,
    tray: ["flip", "swirl", "peek"],
    example: "___",
    targets: [
      { want: "zero", need: ["swirl"] },
      { want: "both", need: ["peek"] },
      { want: "one", need: ["swirl"] },
    ],
  },
};

export const trailFor = (band: LagoonBand): Station[] => [
  ...TRAIL,
  FAR_LIGHT[band],
];

const count = (path: readonly Slot[], stone: Stone) =>
  path.filter((slot) => slot === stone).length;

/**
 * Does this path grant this wish? Decided from the stones alone, by exact
 * arithmetic. No reading, streak or count of beads enters into it.
 */
export function grants(
  station: Station,
  target: Target,
  code: string,
): boolean {
  const path = decodePath(code);
  if (!path || path.length !== station.slots) return false;
  if (path.some((stone) => stone && !station.tray.includes(stone)))
    return false;
  if (
    station.exact &&
    STONES.some((stone) => count(path, stone) !== count(station.exact!, stone))
  )
    return false;
  if (target.need?.some((stone) => !path.includes(stone))) return false;
  return outcomesOf(station.start, path) === target.want;
}

export const LAGOON_REFLECTIONS = ["order", "peek", "again"] as const;
export type LagoonReflection = (typeof LAGOON_REFLECTIONS)[number];
export type LagoonEvidence = {
  v: 1;
  band: LagoonBand;
  /** One kept path per wish, in trail order. */
  solved: string[];
  kept: number;
  changed: number;
  ways: number;
  reflection: LagoonReflection;
};

/** The number of wishes a finished trail must answer in this band. */
export const wishCount = (band: LagoonBand) =>
  trailFor(band).reduce((n, station) => n + station.targets.length, 0);

/** Completion evidence is accepted only when every kept path grants its wish. */
export function checkLagoonEvidence(evidence: LagoonEvidence) {
  if (evidence.v !== LAGOON_MODEL_VERSION) return "wrongVersion";
  const wishes = trailFor(evidence.band).flatMap((station) =>
    station.targets.map((target) => ({ station, target })),
  );
  if (evidence.solved.length !== wishes.length) return "wrongCount";
  return wishes.every(({ station, target }, i) =>
    grants(station, target, evidence.solved[i]),
  )
    ? "ok"
    : "wrongPath";
}
