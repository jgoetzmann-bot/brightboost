import type { ComponentProps } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, it, vi, describe, expect } from "vitest";
import MoveMeasureGame from "../MoveMeasureGame";
import zh from "@/locales/zh-CN/common.json";
import type GameShell from "../shared/GameShell";
import { changeLanguage } from "@/i18n";
import en from "@/locales/en/common.json";
import es from "@/locales/es/common.json";
import vietnamese from "@/locales/vi/common.json";

// Keep the actual game and translations; isolate the unrelated shell/routing.
vi.mock("../shared/GameShell", () => ({
  default: ({ children, onComplete }: ComponentProps<typeof GameShell>) =>
    children({ onFinish: onComplete, reducedEffects: false }),
}));

const locales = { es, vi: vietnamese };
afterEach(async () => {
  cleanup();
  await changeLanguage("en");
});
describe("#818 — Move & Measure locale parity and feedback", () => {
  it.each(["es", "vi"] as const)(
    "%s has the English keys, no obsolete keys, and matching interpolation",
    (language) => {
      const copy = locales[language].games.moveMeasure as Record<
        string,
        string
      >;
      expect(Object.keys(copy).sort()).toEqual(
        Object.keys(en.games.moveMeasure).sort(),
      );
      for (const [key, value] of Object.entries(en.games.moveMeasure)) {
        expect(copy[key]?.match(/{{\w+}}/g) ?? [], key).toEqual(
          value.match(/{{\w+}}/g) ?? [],
        );
      }
    },
  );

  it.each(Object.entries({ en, es, vi: vietnamese, "zh-CN": zh }))(
    "renders localized flags, controls and measurements for %s",
    async (lang, copy) => {
      await changeLanguage(lang);
      expect(Object.keys(copy.workshop).sort()).toEqual(
        Object.keys(en.workshop).sort(),
      );
      for (const [key, value] of Object.entries(copy.workshop)) {
        expect(value.match(/{{\w+}}/g) ?? [], key).toEqual(
          en.workshop[key as keyof typeof en.workshop].match(/{{\w+}}/g) ?? [],
        );
      }
      render(<MoveMeasureGame />);
      const text = copy.workshop;
      expect(screen.getByRole("slider", { name: text.power })).toBeVisible();
      expect(
        screen.getByText(text.flag.replace("{{value}}", "4.5 m"), {
          exact: false,
        }),
      ).toBeVisible();
      fireEvent.click(
        screen.getByRole("button", { name: new RegExp(text.run) }),
      );
      expect(
        screen.getByText(text.short.replace("{{amount}}", "0.7 m"), {
          exact: false,
        }),
      ).toBeVisible();
    },
  );
});
