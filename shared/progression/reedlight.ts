/** Siltglass Dock: authored simulation readings (0–6 cloudiness, lower is clearer). */
export const CONDITIONS = ["normal", "storm", "mixed"] as const;
export const FINDINGS = ["mesh", "reed", "close"] as const;
export type Condition = (typeof CONDITIONS)[number];
export type Finding = (typeof FINDINGS)[number];
export type Band = "k2" | "g3_5";
export type Pair = [number, number];
export const SAMPLES: Record<
  Condition,
  { inlet: number; flow: number; k2: Pair[]; g3_5: Pair[] }
> = {
  normal: {
    inlet: 6,
    flow: 2,
    k2: [
      [5, 2],
      [4, 2],
      [5, 3],
      [4, 2],
      [5, 3],
    ],
    g3_5: [
      [5, 3],
      [4, 2],
      [5, 3],
      [4, 3],
      [5, 2],
    ],
  },
  storm: {
    inlet: 6,
    flow: 4,
    k2: [
      [6, 4],
      [5, 4],
      [6, 5],
      [6, 4],
      [5, 4],
    ],
    g3_5: [
      [6, 5],
      [5, 4],
      [6, 5],
      [6, 4],
      [5, 4],
    ],
  },
  mixed: {
    inlet: 5,
    flow: 2,
    k2: [
      [4, 4],
      [3, 3],
      [4, 3],
      [4, 2],
      [5, 3],
    ],
    g3_5: [
      [4, 4],
      [3, 3],
      [4, 3],
      [4, 2],
      [5, 3],
    ],
  },
};
export type FieldReport = {
  conditionId: Condition;
  prediction: Finding;
  inflowMatched: boolean;
  intervalMatched: boolean;
  trials: Pair[];
  controlAnswer: "fixed" | "module" | "value" | null;
  claimAnswer: Finding | "drink";
};
export const minimumPairs = (band: Band) => (band === "k2" ? 1 : 3);
export function means(rows: Pair[]): Pair {
  const sum = rows.reduce<Pair>(([a, b], [c, d]) => [a + c, b + d], [0, 0]);
  return [sum[0] / rows.length, sum[1] / rows.length];
}
export function finding(rows: Pair[]): Finding {
  const [screen, reed] = means(rows);
  return Math.abs(screen - reed) < 0.75
    ? "close"
    : screen < reed
      ? "mesh"
      : "reed";
}
/** A prediction can be wrong. Only a fair comparison and an evidence-based final claim count. */
export function checkReport(report: FieldReport, band: Band) {
  if (report.claimAnswer === "drink") return "wrongDrink";
  if (!report.inflowMatched || !report.intervalMatched) return "wrongCtrl";
  const reference = SAMPLES[report.conditionId][band];
  if (
    report.trials.length < minimumPairs(band) ||
    report.trials.length > reference.length
  )
    return "needSamples";
  if (
    !report.trials.every(
      ([a, b], i) => reference[i][0] === a && reference[i][1] === b,
    )
  )
    return "wrongData";
  if (band === "g3_5" && report.controlAnswer !== "fixed")
    return "wrongControl";
  return finding(report.trials) === report.claimAnswer ? "ok" : "wrongData";
}
