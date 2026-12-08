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
