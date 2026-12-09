import { describe, expect, it } from "vitest";
import { findPublicPage, publicHref } from "../pages";

describe("public language URLs", () => {
  it("round-trips the public home, nested plans and game links", () => {
    expect(publicHref("/", "es")).toBe("/es/");
    expect(findPublicPage("/es")?.language).toBe("es");
    expect(findPublicPage("/for-teachers")?.language).toBe("en");
    expect(publicHref("/plans/classroom", "es")).toBe("/es/plans/classroom");
    expect(publicHref("/es/try/?band=g3_5#start", "en")).toBe(
      "/try?band=g3_5#start",
    );
  });

  it("never turns unknown paths, auth, fragments or other origins into public pages", () => {
    for (const path of [
      "/essay",
      "/es/no-such-page",
      "/plans/missing",
      "/teacher/signup?intent=home",
      "#plans",
      "//other.test/for-teachers",
    ]) {
      expect(findPublicPage(path)).toBeUndefined();
      expect(publicHref(path, "es")).toBe(path);
    }
  });
});
