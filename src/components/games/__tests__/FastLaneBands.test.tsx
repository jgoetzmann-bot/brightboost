import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import FastLane, { bestLanes } from "../FastLaneGame";
import {
  forecastRows,
  upperForecast,
  type DrivingPhase,
} from "../fastLaneForecast";
import type { GameResult, MissionBriefing } from "../shared/GameShell";
vi.mock("react-i18next", async () =>
  (await import("@/test/i18nMock")).enMock(),
);
vi.mock("../shared/GameShell", () => ({
  default: ({
    briefing,
    children,
    onComplete,
  }: {
    briefing: MissionBriefing;
    children: (c: {
      onFinish: (r: GameResult) => void;
      reducedEffects: boolean;
    }) => ReactNode;
    onComplete: (r: GameResult) => void;
  }) => (
    <>
      <p>{briefing.story}</p>
      {children({ onFinish: onComplete, reducedEffects: false })}
    </>
  ),
}));

describe("Fast Lane grade bands", () => {
  it("every upper-band round has a reachable all-green route; rotated and tied solutions earn equal credit", () => {
    let tied = false;
    for (const phase of [
      "practice",
      "signals",
      "lookAhead",
      "challenge",
      "exitTicket",
    ] as DrivingPhase[])
      for (let r = 0; r < 8; r++)
        for (let shift = 0; shift < 3; shift++) {
          const state = upperForecast(phase, r, shift),
            rows = forecastRows(state);
          const winners = [0, 1, 2].filter((i) =>
            rows.every((row) => row[i] === "safe"),
          );
          expect(winners.length).toBeGreaterThan(0);
          expect(bestLanes(state)).toEqual(winners);
          if (winners.length > 1) tied = true;
          if (phase === "exitTicket") {
            expect(rows.length).toBe(3);
            expect(
              [0, 1, 2].filter((i) =>
                rows.slice(0, 2).every((row) => row[i] === "safe"),
              ).length,
            ).toBeGreaterThan(winners.length);
          }
        }
    expect(tied).toBe(true);
  });
  it("keeps K–2 on its original single-row practice", () => {
    render(<FastLane config={{ gradeBand: "k2" }} />);
    fireEvent.click(screen.getByRole("button", { name: "Let's Go!" }));
    expect(screen.getByRole("button", { name: "A" })).toBeEnabled();
    expect(screen.queryByText("Turn 2")).toBeNull();
  });
  it("plays the full older course, explains a later red, and only calls a full forecast correct", () => {
    const done = vi.fn();
    render(<FastLane config={{ gradeBand: "g3_5" }} onComplete={done} />);
    expect(screen.getAllByText(/greenhouse cart/i).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Let's Go!" }));
    for (let round = 0; round < 21; round++) {
      const options = screen.getAllByRole("button", { name: /^Lane [ABC]:/ });
      const target = options.find((b) =>
        round === 0
          ? /Green, Red$/.test(b.getAttribute("aria-label")!)
          : !/Red|Yellow/.test(b.getAttribute("aria-label")!),
      );
      expect(target).toBeDefined();
      fireEvent.click(target!);
      if (round === 0) expect(screen.getByText(/turn 2: Red/i)).toBeVisible();
      fireEvent.click(
        screen.getByRole("button", {
          name: round === 20 ? "See Results" : "Next",
        }),
      );
    }
    fireEvent.click(screen.getByRole("button", { name: "Finish" }));
    expect(done).toHaveBeenCalledWith(
      expect.objectContaining({
        gameKey: "fast_lane",
        total: 315,
        score: 310,
        roundsCompleted: 21,
        accuracy: 95,
        firstTryClear: false,
        streakMax: 20,
      }),
    );
  });
});
