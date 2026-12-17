import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import GotchaGearsGame from "../GotchaGearsGame";
import i18n from "@/i18n";

vi.mock("@/hooks/usePersonalBest", () => ({ usePersonalBest: () => null }));

// Evaluate only the canonical content literal: never execute the seed or touch a DB.
const seed = readFileSync("prisma/seed.cjs", "utf8");
const literal = seed.match(
  /const gotchaGameContent = JSON\.stringify\(([\s\S]*?)\);/,
);
if (!literal) throw new Error("Canonical Gotcha Gears content was not found");
const canonical = runInNewContext(`(${literal[1]})`);

beforeEach(async () => {
  await i18n.changeLanguage("en");
  vi.useFakeTimers();
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }),
  );
});
afterEach(async () => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  await i18n.changeLanguage("en");
});

function start(config: Record<string, unknown>) {
  const complete = vi.fn();
  render(<GotchaGearsGame config={config} onComplete={complete} />);
  fireEvent.click(
    screen.getByRole("button", { name: /let.s go|start|iniciar/i }),
  );
  return complete;
}
const legacy = {
  rounds: Array.from({ length: 7 }, (_, i) => {
    const field = (part: string) => ({
      i18nKey: "content.gotchaGame.r" + (i + 1) + "." + part,
    });
    return {
      clueText: field("clue"),
      correctLabel: field("correct"),
      distractors: [field("d1"), field("d2")],
      hint: field("hint"),
    };
  }),
};
describe("Canonical machines and teacher-authored overrides", () => {
  it.each(["k2", "g3_5"])(
    "serves the workshop to %s and never spends a life while idle",
    async (gradeBand) => {
      expect(canonical).toEqual({
        gameKey: "gotcha_gears_unity",
        machineVersion: 2,
      });
      const finish = start({ ...canonical, gradeBand });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(60000);
      });
      expect(screen.getByText("Machine 1 of 7")).toBeVisible();
      expect(screen.getByRole("button", { name: "8 teeth" })).toBeEnabled();
      expect(finish).not.toHaveBeenCalled();
    },
  );
  it.each([{}, legacy, { ...legacy, roundsGradeBand: "k2" }])(
    "uses machines for fallback and old stock content",
    (config) => {
      start({ ...config, gradeBand: "g3_5" });
      expect(screen.getByText("Machine 1 of 7")).toBeVisible();
    },
  );
  it("does not discard edited legacy rounds that resemble the seed", () => {
    const rounds = legacy.rounds.map((round: object, index: number) =>
      index ? round : { ...round, clueText: "Teacher-authored variation" },
    );
    start({ ...legacy, rounds, gradeBand: "g3_5" });
    expect(screen.getByText(/Teacher-authored variation/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: `⚙️ ${i18n.t("content.gotchaGame.r1.correct")}`,
      }),
    ).toBeInTheDocument();
  });

  it("preserves an intentional legacy authored override", () => {
    start({
      gradeBand: "g3_5",
      rounds: [
        {
          clueText: "Authored clue",
          correctLabel: "Custom answer",
          distractors: ["Other answer"],
        },
      ],
    });
    expect(screen.getByText(/Authored clue/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "⚙️ Custom answer" }),
    ).toBeInTheDocument();
  });

  it("prefers explicit per-band authored content and localizes its answers", async () => {
    await i18n.changeLanguage("es");
    start({
      ...canonical,
      gradeBand: "g3_5",
      roundsByBand: {
        g3_5: [
          {
            clueText: { en: "Custom clue", es: "Pista personalizada" },
            correctLabel: { en: "Correct", es: "Correcta" },
            distractors: { en: ["Other"], es: ["Otra"] },
          },
        ],
      },
    });
    expect(screen.getByText(/Pista personalizada/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "⚙️ Correcta" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "⚙️ Otra" })).toBeInTheDocument();
  });

  it("asks for a Spanish speed prediction before the drop", async () => {
    await i18n.changeLanguage("es");
    start({ ...canonical, gradeBand: "g3_5" });
    const gap = screen.getByRole("button", {
      name: "Poner engranaje en el hueco",
    });
    fireEvent.click(screen.getByRole("button", { name: "12 dientes" }));
    fireEvent.click(gap);
    expect(gap).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(screen.getByRole("button", { name: /Igual/ }));
    fireEvent.click(gap);
    expect(screen.getByText(/Predijiste/)).toBeVisible();
  });
});
