import type { ComponentProps } from "react";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import MoveMeasureGame from "../MoveMeasureGame";
import GotchaGearsGame from "../GotchaGearsGame";
import { gearRounds, repairs } from "@shared/progression/workshop";
import type GameShell from "../shared/GameShell";
vi.mock("react-i18next", async () => {
  const { enMock } = await import("@/test/i18nMock");
  return enMock();
});
vi.mock("../shared/GameShell", () => ({
  default: ({ children, onComplete }: ComponentProps<typeof GameShell>) =>
    children({ onFinish: onComplete, reducedEffects: true }),
}));
afterEach(() => {
  cleanup();
  sessionStorage.clear();
});
function keyboard() {
  const user = userEvent.setup();
  return async function press(name: string | RegExp) {
    const button = screen.getByRole("button", { name });
    for (let i = 0; i < 16 && document.activeElement !== button; i++)
      await user.tab();
    expect(button).toHaveFocus();
    await user.keyboard("{Enter}");
  };
}
it.each(["k2", "g3_5"])(
  "uses the keyboard for a full %s meet, restore, kept retry, card and new target",
  async (gradeBand) => {
    const done = vi.fn(),
      press = keyboard();
    render(<MoveMeasureGame config={{ gradeBand }} onComplete={done} />);
    const run = async () => {
      if (gradeBand === "g3_5") await press(/Use my guess/);
      await press(/Go!/);
    };
    for (let i = 0; i < 3; i++) {
      await run();
      await press(/Next/);
    }
    await press(/Toss.*Throw angle/);
    expect(screen.queryByRole("slider", { name: "Power" })).toBeNull();
    expect(screen.getByRole("button", { name: /Go!/ })).toBeDisabled();
    await press(/45°/);
    await run();
    expect(screen.getByText("8.1 m")).toBeVisible();
    await press(/first setting/);
    expect(screen.getAllByText("7.0 m")).toHaveLength(2);
    await press("Try again");
    await press(/15°/);
    await run();
    expect(screen.getByText(/Best retry kept/)).toHaveTextContent("8/10");
    await press("Try again");
    expect(screen.getByRole("button", { name: /15°/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await run();
    await press(/Next/);
    await press(/shorter distance/);
    await press("Save privately");
    await press(/new flag/);
    expect(screen.getByText(/Flag at 14.0 m/)).toBeVisible();
    await press(/15°/);
    await run();
    await press("Try again");
    await press(/45°/);
    await run();
    await press(/Next/);
    await press(/farther/);
    await press(/Finish/);
    expect(done).toHaveBeenCalledOnce();
    expect(done).toHaveBeenCalledWith(
      expect.objectContaining({
        total: 40,
        gameSpecific: {
          dash: 5,
          jump: 5,
          toss: 7,
          impEvent: "toss",
          impScore: 8,
          exitCorrect: true,
        },
      }),
    );
  },
  15000,
);
it.each(["k2", "g3_5"] as const)(
  "repairs all %s machines using only the keyboard with no motion bonus",
  async (gradeBand) => {
    const done = vi.fn(),
      press = keyboard();
    render(<GotchaGearsGame config={{ gradeBand }} onComplete={done} />);
    const solve = async (n: number) => {
      await press(new RegExp("^" + n + " teeth"));
      if (gradeBand === "g3_5") await press(/Same speed/);
      await press("Place gear in gap");
    };
    await solve(8);
    expect(screen.getByText(/Too fast for/)).toBeVisible();
    await press("Take the gear out");
    expect(screen.getByText(/Tried/)).toBeVisible();
    for (const [i, m] of gearRounds(gradeBand).entries()) {
      await solve(repairs(m)[0]);
      await press(i === 6 ? /Build for a partner/ : /Next/);
    }
    expect(screen.queryByRole("button", { name: /falling/ })).toBeNull();
    await press("Test my machine");
    await press("Save privately");
    await press("Give it to a partner");
    await solve(8);
    await press(/Compare machines/);
    expect(screen.getByText(/Before.*12 teeth/)).toBeVisible();
    expect(screen.getByText(/After.*8 teeth/)).toBeVisible();
    await press("Save privately");
    await press("Finish");
    expect(done).toHaveBeenCalledOnce();
    expect(done).toHaveBeenCalledWith(
      expect.objectContaining({
        score: 280,
        gameSpecific: { v: 2, correctCount: 7, attempts: 8, requiredRounds: 7 },
      }),
    );
  },
  15000,
);
