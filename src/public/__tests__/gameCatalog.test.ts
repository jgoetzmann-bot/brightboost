import { describe, expect, it } from "vitest";
import { staticPublicDocument } from "@/test/staticPublicDocument";
import { findPublicPage, publicHref } from "../pages";

describe("public STEM game discovery", () => {
  it.each([
    ["/games/qubit-cove", "Qubit Cove", "Cala Cúbit"],
    ["/games/lantern-grove", "Lantern Grove", "Bosque de luces"],
  ])(
    "exposes both language versions of %s before JavaScript",
    (path, en, es) => {
      for (const lang of ["en", "es"] as const) {
        const canonical = lang === "es" ? "/es" + path : path;
        expect(findPublicPage(canonical)?.page.view).toBe("pages/FeaturedGame");
        expect(publicHref(path + "?band=g3_5", lang)).toBe(
          canonical + "?band=g3_5",
        );
        const doc = staticPublicDocument(canonical);
        expect(doc.title).toContain(lang === "es" ? es : en);
        const game = JSON.parse(
          doc.querySelector("#bb-game-schema")!.textContent!,
        );
        expect(game["@type"]).toEqual(["VideoGame", "LearningResource"]);
        expect(game.isAccessibleForFree).toBe(true);
        expect(game.url).toBe("https://brightboost.org" + canonical);
        expect(
          doc.querySelector('link[rel="describedby"]')?.getAttribute("href"),
        ).toBe("https://brightboost.org/games.json");
        expect(game.inLanguage).toBe(lang);
        expect(game.educationalLevel).toHaveLength(2);
        expect(game.teaches).toHaveLength(2);
        expect(
          doc.querySelector('link[rel="canonical"]')?.getAttribute("href"),
        ).toBe(game.url);
        expect(doc.querySelector("meta[name=robots]")).toBeNull();
      }
    },
  );
  it("lists only the two playable demos and leaves classroom routes private", () => {
    const doc = staticPublicDocument("/es/");
    const list = JSON.parse(
      doc.querySelector("#bb-game-schema")?.textContent ?? "{}",
    );
    expect(
      list.itemListElement?.map((item: { url: string }) => item.url),
    ).toEqual([
      "https://brightboost.org/es/games/qubit-cove",
      "https://brightboost.org/es/games/lantern-grove",
    ]);
    expect(findPublicPage("/games/unknown")).toBeUndefined();
    expect(findPublicPage("/student/specialty")).toBeUndefined();
    expect(
      staticPublicDocument("/donate").querySelector("#bb-game-schema"),
    ).toBeNull();
  });
});
