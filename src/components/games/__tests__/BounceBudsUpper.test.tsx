import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ComponentProps } from "react";
import type GameShell from "../shared/GameShell";
import i18n from "@/i18n";
import Bounce from "../BounceBudsGame";
import { BOUNCE_BUDS_ROUNDS } from "../gradeBandContent";

vi.mock("../shared/GameShell", () => ({
  default: ({ children, onComplete }: ComponentProps<typeof GameShell>) =>
    children({ onFinish: onComplete, reducedEffects: true }),
}));
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) =>
    setTimeout(() => f(Date.now()), 16),
  );
  vi.stubGlobal("cancelAnimationFrame", clearTimeout);
});
afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  await i18n.changeLanguage("en");
});
it.each(["en", "es"])(
  "hits all four possible upper-grade targets with the real physics loop in %s",
  async (lang) => {
    await i18n.changeLanguage(lang);
    for (let pos = 0; pos < 4; pos++) {
      const rand = vi.spyOn(Math, "random").mockReturnValue(0.99);
      if (pos > 0) {
        for (let n = 3; n > pos; n--) rand.mockReturnValueOnce(0.99);
        rand.mockReturnValueOnce(0);
      }
      const { unmount, container } = render(
        <Bounce config={{ gradeBand: "g3_5" }} />,
      );
      act(() => vi.advanceTimersByTime(1100));
      const answer = lang === "en" ? "Photosynthesis" : "Fotosíntesis";
      const buttons = container.querySelectorAll(".bb-buds button");
      expect(buttons).toHaveLength(4);
      expect(
        screen.getByText(
          lang === "es" ? /Elige una respuesta/ : /Choose an answer/,
        ),
      ).toBeVisible();
      expect(buttons[pos]).toHaveTextContent(answer);
      fireEvent.click(buttons[pos]);
      act(() => vi.advanceTimersByTime(3400));
      expect(screen.getByText(/1\/9/)).toBeVisible();
      unmount();
      rand.mockRestore();
    }
  },
);
it("has exactly four distinct answers for every upper round in both languages", () => {
  for (const q of BOUNCE_BUDS_ROUNDS.g3_5)
    for (const lang of ["en", "es"]) {
      expect(q.clueText[lang]).toBeTruthy();
      expect(q.correctLabel[lang]).toBeTruthy();
      expect(new Set([q.correctLabel[lang], ...q.distractors[lang]]).size).toBe(
        4,
      );
    }
});
