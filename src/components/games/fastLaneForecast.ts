export type Signal = "safe" | "blocked" | "caution";
export type SignalRow = [Signal, Signal, Signal];
export interface LaneState {
  current: SignalRow;
  next?: SignalRow;
  later?: SignalRow;
}
export type DrivingPhase =
  | "practice"
  | "signals"
  | "lookAhead"
  | "challenge"
  | "exitTicket";

// Each string is one lane read from now to the last forecast. Some lanes
// start identically, so the learner must use the second or third signal.
const routes = {
  practice: [
    ["GG", "GR", "RG"],
    ["YG", "GG", "GY"],
  ],
  signals: [
    ["GY", "GR", "GG"],
    ["GG", "RG", "GG"],
    ["GG", "YG", "GY"],
  ],
  lookAhead: [
    ["GGR", "GGG", "GRG"],
    ["GGY", "GYG", "GGG"],
    ["GGG", "GGG", "GGR"],
  ],
  challenge: [
    ["GGG", "GGY", "GRG"],
    ["GYG", "GGG", "GGR"],
    ["GGR", "GGY", "GGG"],
    ["GGG", "YGG", "GGG"],
  ],
  exitTicket: [
    ["GGR", "GGG", "GGY"],
    ["GGG", "GGY", "GGR"],
  ],
} as const;
const signals: Record<string, Signal> = {
  G: "safe",
  Y: "caution",
  R: "blocked",
};

export function upperForecast(
  phase: DrivingPhase,
  round: number,
  shift: number,
): LaneState {
  const choices = routes[phase];
  const lanes = choices[round % choices.length];
  const row = (turn: number): SignalRow => [
    signals[lanes[shift % 3][turn]],
    signals[lanes[(shift + 1) % 3][turn]],
    signals[lanes[(shift + 2) % 3][turn]],
  ];
  return {
    current: row(0),
    next: row(1),
    ...(lanes[0].length === 3 ? { later: row(2) } : {}),
  };
}

export function forecastRows(state: LaneState) {
  return [state.current, state.next, state.later].filter(
    (r): r is SignalRow => r !== undefined,
  );
}
