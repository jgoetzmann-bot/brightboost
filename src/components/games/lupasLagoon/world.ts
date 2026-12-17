/**
 * The lagoon map. Three boardwalks joined by tide stones in the middle column.
 * A tide stone rises when the places before it are finished, so the route a
 * learner chooses is always visible and never depends on timing.
 */
export const COLS = 11;
export const ROWS = 9;
export type Tile = readonly [number, number];
export type PlaceId =
  | "landing"
  | "falls"
  | "sands"
  | "pool"
  | "point"
  | "bridge"
  | "light";

export const START: Tile = [5, 8];
export const PLACES: Record<PlaceId, Tile> = {
  landing: [3, 8],
  falls: [1, 6],
  sands: [9, 6],
  pool: [5, 4],
  point: [1, 2],
  bridge: [9, 2],
  light: [5, 0],
};
export const PLACE_ORDER: readonly PlaceId[] = [
  "landing",
  "falls",
  "sands",
  "pool",
  "point",
  "bridge",
  "light",
];
/** What must be finished before a place can be visited. */
export const NEEDS: Record<PlaceId, readonly PlaceId[]> = {
  landing: [],
  falls: ["landing"],
  sands: ["landing"],
  pool: ["falls", "sands"],
  point: ["pool"],
  bridge: ["pool"],
  light: ["point", "bridge"],
};
/** Tide stones and the places that raise them. */
export const TIDE_STONES: ReadonlyArray<{
  at: Tile;
  needs: readonly PlaceId[];
}> = [
  { at: [5, 7], needs: ["landing"] },
  { at: [5, 5], needs: ["falls", "sands"] },
  { at: [5, 3], needs: ["pool"] },
  { at: [5, 1], needs: ["point", "bridge"] },
];
/** Fixed spots where Lupa finds a keepsake. Optional and never scored. */
export const SHELLS: readonly Tile[] = [
  [7, 8],
  [3, 7],
  [7, 1],
];

const key = ([x, y]: Tile) => x + "," + y;
const BOARDS = new Set<string>();
for (let x = 3; x <= 7; x++) BOARDS.add(key([x, 8]));
for (let x = 1; x <= 9; x++) {
  BOARDS.add(key([x, 6]));
  BOARDS.add(key([x, 2]));
}
BOARDS.add(key([5, 4]));
BOARDS.add(key([5, 0]));
for (const shell of SHELLS) BOARDS.add(key(shell));

export const REEDS: readonly Tile[] = [
  [1, 1],
  [9, 1],
  [1, 4],
  [8, 4],
  [2, 8],
  [8, 8],
  [3, 4],
  [9, 4],
];

export const same = (a: Tile, b: Tile) => a[0] === b[0] && a[1] === b[1];
export const isBoard = (tile: Tile) => BOARDS.has(key(tile));
export const tideStoneAt = (tile: Tile) =>
  TIDE_STONES.find((stone) => same(stone.at, tile));

export function canVisit(place: PlaceId, done: ReadonlySet<PlaceId>) {
  return NEEDS[place].every((needed) => done.has(needed));
}

export function walkable(tile: Tile, done: ReadonlySet<PlaceId>) {
  const [x, y] = tile;
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return false;
  if (isBoard(tile)) {
    const place = placeAt(tile);
    return !place || canVisit(place, done);
  }
  const stone = tideStoneAt(tile);
  return !!stone && stone.needs.every((needed) => done.has(needed));
}

export function placeAt(tile: Tile): PlaceId | null {
  return PLACE_ORDER.find((id) => same(PLACES[id], tile)) ?? null;
}

const STEPS: readonly Tile[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

/** Shortest walk from one tile to another, or null when the tide is in the way. */
export function route(
  from: Tile,
  to: Tile,
  done: ReadonlySet<PlaceId>,
): Tile[] | null {
  if (!walkable(to, done)) return null;
  const seen = new Map<string, Tile | null>([[key(from), null]]);
  const queue: Tile[] = [from];
  while (queue.length) {
    const here = queue.shift()!;
    if (same(here, to)) {
      const path: Tile[] = [];
      let at: Tile | null = here;
      while (at && !same(at, from)) {
        path.unshift(at);
        at = seen.get(key(at)) ?? null;
      }
      return path;
    }
    for (const [dx, dy] of STEPS) {
      const next: Tile = [here[0] + dx, here[1] + dy];
      if (seen.has(key(next)) || !walkable(next, done)) continue;
      seen.set(key(next), here);
      queue.push(next);
    }
  }
  return null;
}

/** The first place on the trail that is open and not finished yet. */
export function nextPlace(done: ReadonlySet<PlaceId>): PlaceId | null {
  return PLACE_ORDER.find((id) => !done.has(id) && canVisit(id, done)) ?? null;
}
