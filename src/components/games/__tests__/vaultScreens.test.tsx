import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import i18n from "@/i18n";
import { BitStrip } from "../QuantumQuestGame";
import { BUILTIN_LEVELS, TankTrekCore } from "../TankTrekGame";
import ReedlightGame from "../reedlight/ReedlightGame";
import { fresh } from "../reedlight/draft";
import { Votes } from "../sparbots/Votes";
import { newDraft, referenceCards } from "../sparbots/model";

const pick = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

it("separates counting from prediction and resets both when the strip changes", async () => {
  await i18n.changeLanguage("en");
  render(<BitStrip />);
  expect(screen.getByText("0 · 0 · 0")).toBeVisible();
  pick("1");
  expect(screen.queryByText("0 or 1")).toBeNull();
  pick("0");
  pick("Only 0");
  expect(screen.queryByText("Try another strip")).toBeNull();
  pick("0 or 1");
  pick("Try another strip");
  expect(screen.getByText("1 · 0 · 1")).toBeVisible();
  expect(screen.queryByText("0 or 1")).toBeNull();
  expect(screen.getByRole("button", { name: "0" })).toBeEnabled();
});

it.each(["k2", "g3_5"] as const)(
  "shows all three pairs at the %s claim and keeps exploration out of progress",
  async (band) => {
    await i18n.changeLanguage("en");
    const onReport = vi.fn();
    const key = "bb.reedlight.v1:replay:" + band;
    localStorage.setItem(
      key,
      JSON.stringify({
        ...fresh("mixed"),
        view: "station",
        phase: "claim",
        pos: 3,
        seen: true,
        started: true,
        prediction: "reed",
        mesh: true,
        reed: true,
        n: 3,
      }),
    );
    try {
      render(
        <MemoryRouter
          future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
        >
          <ReedlightGame
            scope="replay"
            completed={["normal"]}
            band={band}
            onReport={onReport}
            preview
          />
        </MemoryRouter>,
      );
      const table = screen.getByRole("table");
      expect(
        within(table)
          .getAllByRole("cell")
          .map((c) => c.textContent),
      ).toEqual(["4", "4", "3", "3", "4", "3", "3.67", "3.33"]);
      fireEvent.click(screen.getByText("Follow the muddy water"));
      fireEvent.click(await screen.findByRole("button", { name: "Gravel" }));
      expect(screen.getByText(/Some bits sink/)).toBeVisible();
      expect(!!screen.queryByText(/FNU/)).toBe(band === "g3_5");
      expect(onReport).not.toHaveBeenCalled();
    } finally {
      localStorage.removeItem(key);
    }
  },
);

it("compares both rules without editing the learner's deck", async () => {
  await i18n.changeLanguage("en");
  const draft = { ...newDraft(3), cards: referenceCards(3) };
  const start = JSON.stringify(draft);
  render(<Votes draft={draft} round={1} upper />);
  fireEvent.click(screen.getByText("Same cards, new rule"));
  expect(await screen.findByText("9/9")).toBeVisible();
  expect(screen.getByText("0/9")).toBeVisible();
  expect(screen.getByText("0/6")).toBeVisible();
  pick("Light");
  // The current tie breaks are replayed against both rules.
  expect(screen.getByText("5/9")).toBeVisible();
  expect(screen.getByText("3/9")).toBeVisible();
  expect(JSON.stringify(draft)).toBe(start);
});

it("keeps single steps distinct from an upper-grade repeat and counts every step", async () => {
  await i18n.changeLanguage("en");
  const done = vi.fn();
  const game = (gradeBand: "k2" | "g3_5") => (
    <TankTrekCore config={{ ...BUILTIN_LEVELS, gradeBand }} onFinish={done} />
  );
  const { rerender } = render(game("k2"));
  expect(screen.queryByRole("button", { name: /repeat 3 times/i })).toBeNull();
  rerender(game("g3_5"));
  pick("Forward");
  expect(screen.getByText(/Steps: 1/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /repeat 3 times/i }));
  expect(screen.getByText(/Steps: 4/)).toBeVisible();
  expect(done).not.toHaveBeenCalled();
});
