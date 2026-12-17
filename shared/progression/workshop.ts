/** Classroom experiments. Only the controlled choices are saved. Derive the results again when opening work. */
export type WorkshopBand = "k2" | "g3_5";
export const events = ["dash", "jump", "toss"] as const;
export type Sport = (typeof events)[number];
export const settings = [0, 1, 2] as const;
export type Setting = (typeof settings)[number];
export const goals = { dash: 4.5, jump: 1.4, toss: 10 };
export const transfer = { target: 14, power: 60 } as const;
export const scales = { dash: [3, 6], jump: [0.8, 2], toss: [0, 20] } as const;
export const angles = [15, 30, 45] as const;
const round = (x: number) => Math.round(x * 10) / 10;
/** The baseline maps power 0–100 onto the original distance ranges. The toss is an ideal equal-height flight at fixed speed on retry. */
export function reading(event: Sport, power: number, setting: Setting): number {
  const [lo, hi] = scales[event];
  const base = lo + ((hi - lo) * power) / 100;
  if (event === "toss")
    return round(
      (base * Math.sin((2 * angles[setting] * Math.PI) / 180)) /
        Math.sin(Math.PI / 3),
    );
  return round(base + (setting - 1) * (event === "dash" ? 0.5 : 0.2));
}
export const errorFromFlag = (value: number, flag: number) =>
  round(value - flag);
export function scoreDistance(event: Sport, value: number) {
  const [lo, hi] = scales[event];
  return Math.max(
    0,
    10 -
      Math.round(
        (Math.abs(errorFromFlag(value, goals[event])) * 20) / (hi - lo),
      ),
  );
}
export const thoughts = ["shorter", "same", "farther"] as const;
export type Thought = (typeof thoughts)[number];
export type Card = {
  v: 1;
  band: WorkshopBand;
  event: Sport;
  power: number;
  setting: Setting;
  thought: Thought;
};
export const wheels = [8, 12, 16] as const;
export type Wheel = (typeof wheels)[number];
export type Train = [Wheel, Wheel, Wheel];
export type Gap = 0 | 2;
export type Machine = { drive: Wheel; gap: Gap; middle: Wheel; goal: number };
/** Signed turns for a single clockwise input turn. An idler reverses direction twice but cannot change the final ratio. */
export function mesh([driver, idler, output]: Train): [number, number, number] {
  return [1, -driver / idler, driver / output];
}
export const train = (m: Machine, w: Wheel): Train =>
  m.gap === 2 ? [m.drive, m.middle, w] : [w, m.middle, m.drive];
export function repairs(m: Machine) {
  return wheels.filter((w) => mesh(train(m, w))[2] === m.goal);
}
export const pace = (n: number) => (n > 1 ? "fast" : n === 1 ? "same" : "slow");
export const ratioLabel = (r: number) =>
  r === 1
    ? "1"
    : r === 0.5
      ? "½"
      : r === 2
        ? "2"
        : r === 1.5
          ? "1½"
          : r === 4 / 3
            ? "1⅓"
            : r === 0.75
              ? "¾"
              : "⅔";
/** The fixed end may be the driver or the follower. The center axle can slide, so all sizes mesh. */
export function gearRounds(band: WorkshopBand): Machine[] {
  const k: Machine[] = [
    { drive: 12, middle: 8, gap: 2, goal: 1 },
    { drive: 16, middle: 12, gap: 2, goal: 2 },
    { drive: 8, middle: 12, gap: 2, goal: 0.5 },
    { drive: 16, middle: 8, gap: 2, goal: 1 },
    { drive: 8, middle: 16, gap: 0, goal: 2 },
    { drive: 16, middle: 12, gap: 0, goal: 0.5 },
    { drive: 8, middle: 12, gap: 0, goal: 1 },
  ];
  return band === "k2"
    ? k
    : [
        k[0],
        k[1],
        k[2],
        { drive: 12, middle: 16, gap: 2, goal: 1.5 },
        { drive: 16, middle: 8, gap: 0, goal: 0.75 },
        { drive: 12, middle: 8, gap: 0, goal: 4 / 3 },
        { drive: 8, middle: 16, gap: 2, goal: 2 / 3 },
      ];
}
export const partnerGoals = [0.5, 1, 2] as const;
export type Pair = {
  v: 1;
  band: WorkshopBand;
  drive: Wheel;
  goal: (typeof partnerGoals)[number];
  fault: Wheel;
  fix: Wheel | null;
};
export function fromPair(p: Pair): Machine {
  return { drive: p.drive, goal: p.goal, middle: 12, gap: 2 };
}
function record(x: unknown, fields: string[]): x is Record<string, unknown> {
  if (!x || typeof x !== "object" || Array.isArray(x)) return false;
  const data = x as Record<string, unknown>;
  return (
    Object.keys(data).length === fields.length + 2 &&
    data.v === 1 &&
    (data.band === "k2" || data.band === "g3_5") &&
    fields.every((f) => Object.prototype.hasOwnProperty.call(data, f))
  );
}
export function validCard(x: unknown): x is Card {
  return (
    record(x, ["event", "power", "setting", "thought"]) &&
    events.some((e) => e === x.event) &&
    typeof x.power === "number" &&
    Number.isInteger(x.power) &&
    x.power >= 0 &&
    x.power <= 100 &&
    settings.some((v) => v === x.setting) &&
    thoughts.some((v) => v === x.thought)
  );
}
export function validMachine(x: unknown): x is Pair {
  if (
    !record(x, ["drive", "fault", "goal", "fix"]) ||
    !wheels.some((w) => w === x.drive) ||
    !wheels.some((w) => w === x.fault) ||
    !partnerGoals.some((v) => v === x.goal)
  )
    return false;
  const possible = repairs(fromPair(x as Pair));
  return (
    possible.length === 1 &&
    possible[0] !== x.fault &&
    (x.fix === null || possible[0] === x.fix)
  );
}
