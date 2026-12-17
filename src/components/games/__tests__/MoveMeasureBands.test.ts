import { createElement, type ComponentProps } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BAND_CONFIG } from "../gradeBandContent";
import MoveMeasureGame, {
  dashMeasurement,
  jumpMeasurement,
  tossMeasurement,
} from "../MoveMeasureGame";
import type GameShell from "../shared/GameShell";

vi.mock("react-i18next", async () => {
  const { enMock } = await import("@/test/i18nMock");
  return enMock();
});
// Keep the real playfield, phase transitions and scorer; isolate shell routing.
vi.mock("../shared/GameShell", () => ({
  default: ({ children, onComplete }: ComponentProps<typeof GameShell>) =>
    children({ onFinish: onComplete, reducedEffects: false }),
}));

const BANDS = ["k2", "g3_5"] as const;

describe("Move & Measure grade-band configuration", () => {
  it.each(BANDS)("%s has valid band configuration", (band) => {
    const config = BAND_CONFIG[band];

    expect(config.decimalPlaces).toBeGreaterThanOrEqual(0);

    if (band === "k2") {
      expect(config.enablePredict).toBe(false);
      expect(config.showDecimals).toBe(true);
      expect(config.compareMeasurements).toBe(true);
    }

    if (band === "g3_5") {
      expect(config.enablePredict).toBe(true);
      expect(config.showDecimals).toBe(true);
      expect(config.compareMeasurements).toBe(true);
      expect(config.decimalPlaces).toBe(1);
    }
  });

  it("measurement functions return positive decimal values", () => {
    expect(dashMeasurement(0)).toBeGreaterThan(0);
    expect(dashMeasurement(1)).toBeGreaterThan(dashMeasurement(0));

    expect(jumpMeasurement(0)).toBeGreaterThan(0);
    expect(jumpMeasurement(1)).toBeGreaterThan(jumpMeasurement(0));

    expect(tossMeasurement(0)).toBe(0);
    expect(tossMeasurement(50)).toBeGreaterThan(tossMeasurement(0));
  });

  it("g3_5 measurement values are valid", () => {
    const dash = dashMeasurement(0.5);
    const jump = jumpMeasurement(0.5);
    const toss = tossMeasurement(50);

    for (const measurement of [dash, jump, toss]) {
      expect(Number.isFinite(measurement)).toBe(true);
      expect(measurement).toBeGreaterThanOrEqual(0);
    }
  });
});

afterEach(() => vi.useRealTimers());
it.each(BANDS)(
  "shows the flag first, preserves a signed miss until Next in %s",
  (band) => {
    vi.useFakeTimers();
    render(createElement(MoveMeasureGame, { config: { gradeBand: band } }));
    expect(screen.getByText(/Flag at 4.5 m/)).toBeVisible();
    const prediction = screen.queryByRole("slider", {
      name: "Predict the distance",
    });
    if (band === "g3_5") {
      expect(prediction).toHaveValue("3");
      expect(prediction).toHaveAttribute("aria-valuetext", "3.0 m");
      expect(screen.getByRole("button", { name: /Go!/ })).toBeDisabled();
      fireEvent.change(prediction!, { target: { value: "3.4" } });
    } else expect(prediction).toBeNull();
    fireEvent.change(screen.getByRole("slider", { name: "Power" }), {
      target: { value: "100" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Go!/ }));
    act(() => vi.advanceTimersByTime(60000));
    expect(screen.getByText(/1.5 m past the flag/)).toHaveTextContent("0/10");
    if (band === "g3_5")
      expect(screen.getByText("You predicted 3.4 m.")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Next/ }));
    expect(screen.getByText(/Flag at 1.4 m/)).toBeVisible();
  },
);
