import { PIECE_TYPES, GRID_MAX, walkTrack } from "./trackMakerModel";
import { z } from "zod";
import type { TrackPiece } from "./trackMakerModel";
export type LengthGuess = "shorter" | "same" | "longer";
export type TrackTrial = {
  route: string;
  tiles: number;
  bends: number;
  spinOuts: number;
};
const trial = z.object({
  route: z.string().max(10000),
  tiles: z.number().int().min(1).max(144),
  bends: z.number().int().min(0).max(144),
  spinOuts: z.number().int().nonnegative(),
});
const guess = z.enum(["shorter", "same", "longer"]).nullable();
const notebook = z.object({
  baseline: trial.nullable(),
  comparison: z.object({ trial, guess }).nullable(),
  guess,
});
export type TrackNotebook = z.infer<typeof notebook>;
export function readNotebook(value: unknown): TrackNotebook | null {
  const r = notebook.safeParse(value);
  return r.success ? r.data : null;
}
export function recordTrackTrial(
  path: readonly TrackPiece[],
  spinOuts: number,
): TrackTrial {
  return {
    route: JSON.stringify(path.map((p) => [p.x, p.y, p.type, p.rot])),
    tiles: path.length,
    bends: path.filter(
      (p) => p.type === "gentleCurve" || p.type === "sharpCurve",
    ).length,
    spinOuts,
  };
}
export function lengthChange(a: TrackTrial, b: TrackTrial): LengthGuess {
  return a.tiles === b.tiles
    ? "same"
    : b.tiles > a.tiles
      ? "longer"
      : "shorter";
}

const coordinate = z
  .number()
  .int()
  .min(0)
  .max(GRID_MAX - 1);
const pathSchema = z
  .array(
    z.tuple([
      coordinate,
      coordinate,
      z.enum(PIECE_TYPES),
      z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]),
    ]),
  )
  .min(2)
  .max(GRID_MAX ** 2);
export function replayPath(trial: TrackTrial) {
  try {
    const path = pathSchema
      .parse(JSON.parse(trial.route))
      .map(([x, y, type, rot]) => ({ x, y, type, rot }));
    const walk = walkTrack({
      grid: { w: GRID_MAX, h: GRID_MAX },
      pieces: path,
    });
    if (
      walk.ok &&
      walk.path.length === trial.tiles &&
      walk.path.length === path.length &&
      walk.path.every((p, i) => p === path[i])
    )
      return path;
  } catch {
    /* Older or incomplete notebooks still show their saved counts. */
  }
  return null;
}
export function changedBend(before: TrackPiece[], after: TrackPiece[]) {
  const bends = (path: TrackPiece[]) =>
    path.filter((p) => p.type === "sharpCurve" || p.type === "gentleCurve");
  const a = bends(before),
    b = bends(after);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i],
      y = b[i];
    if (
      !x ||
      !y ||
      x.type !== y.type ||
      x.x !== y.x ||
      x.y !== y.y ||
      x.rot !== y.rot
    )
      return y ?? x;
  }
}
