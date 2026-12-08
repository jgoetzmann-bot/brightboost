import {
  CONDITIONS,
  FINDINGS,
  type Condition,
  type FieldReport,
  type Finding,
} from "@shared/progression/reedlight";
export const phases = ["forecast", "kit", "trials", "claim"] as const;
export type Draft = {
  view: "dock" | "station" | "map" | "success";
  phase: (typeof phases)[number];
  pos: number;
  seen: boolean;
  started: boolean;
  cond: Condition;
  prediction: Finding | null;
  mesh: boolean;
  reed: boolean;
  n: number;
  flow: boolean;
  interval: boolean;
  control: FieldReport["controlAnswer"];
  claim: FieldReport["claimAnswer"] | null;
};
export function fresh(cond: Condition = "normal"): Draft {
  return {
    view: "dock",
    phase: "forecast",
    pos: 0,
    seen: false,
    started: false,
    cond,
    prediction: null,
    mesh: false,
    reed: false,
    n: 0,
    flow: true,
    interval: true,
    control: null,
    claim: null,
  };
}
/** A draft may restore controls, never unlock a condition or claim class credit. */
export function loadDraft(key: string, completed: Condition[]): Draft {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "null");
    if (
      !v ||
      !CONDITIONS.includes(v.cond) ||
      (v.cond !== "normal" && !completed.includes("normal"))
    )
      return fresh();
    const s = fresh(v.cond);
    for (const p of [
      "seen",
      "started",
      "mesh",
      "reed",
      "flow",
      "interval",
    ] as const)
      if (typeof v[p] === "boolean") s[p] = v[p];
    if (["dock", "station", "map", "success"].includes(v.view)) s.view = v.view;
    if (phases.includes(v.phase)) s.phase = v.phase;
    if (Number.isInteger(v.pos) && v.pos >= 0 && v.pos < 4) s.pos = v.pos;
    if (Number.isInteger(v.n) && v.n >= 0 && v.n <= 5) s.n = v.n;
    if (FINDINGS.includes(v.prediction)) s.prediction = v.prediction;
    if ([...FINDINGS, "drink"].includes(v.claim)) s.claim = v.claim;
    if (["fixed", "module", "value"].includes(v.control)) s.control = v.control;
    if (s.view === "success" && (!completed.includes(s.cond) || !s.n))
      return fresh();
    if (!s.prediction) s.phase = "forecast";
    else if (s.phase !== "forecast" && !(s.mesh && s.reed)) s.phase = "kit";
    return s;
  } catch {
    return fresh();
  }
}
