import { describe, expect, it } from "vitest";
import {
  SAMPLES,
  checkReport,
  type FieldReport,
} from "@shared/progression/reedlight";
import { fresh, loadDraft } from "./draft";
const report: FieldReport = {
  conditionId: "normal",
  prediction: "mesh",
  inflowMatched: true,
  intervalMatched: true,
  trials: [
    [5, 3],
    [4, 2],
    [5, 3],
  ],
  controlAnswer: "fixed",
  claimAnswer: "reed",
};
describe("Siltglass evidence", () => {
  it("accepts changed predictions using the class band's actual observations", () => {
    expect(checkReport(report, "g3_5")).toBe("ok");
    const younger = {
      ...report,
      controlAnswer: null,
      trials: SAMPLES.normal.k2.slice(0, 1),
    };
    expect(checkReport(younger, "k2")).toBe("ok");
    expect(checkReport(younger, "g3_5")).toBe("needSamples");
    expect(
      checkReport(
        {
          ...report,
          trials: [
            [1, 1],
            [2, 2],
            [3, 3],
          ],
        },
        "g3_5",
      ),
    ).toBe("wrongData");
    for (const change of [{ inflowMatched: false }, { intervalMatched: false }])
      expect(checkReport({ ...report, ...change }, "g3_5")).toBe("wrongCtrl");
    expect(checkReport({ ...report, controlAnswer: "module" }, "g3_5")).toBe(
      "wrongControl",
    );
    expect(checkReport({ ...report, claimAnswer: "drink" }, "g3_5")).toBe(
      "wrongDrink",
    );
  });
  it("accepts uncertainty at three mixed pairs, then changes the supported claim at five", () => {
    const mixed: FieldReport = {
      ...report,
      conditionId: "mixed",
      trials: SAMPLES.mixed.g3_5.slice(0, 3),
      claimAnswer: "close",
    };
    expect(checkReport(mixed, "g3_5")).toBe("ok");
    expect(checkReport({ ...mixed, claimAnswer: "reed" }, "g3_5")).toBe(
      "wrongData",
    );
    expect(
      checkReport(
        { ...mixed, trials: SAMPLES.mixed.g3_5, claimAnswer: "reed" },
        "g3_5",
      ),
    ).toBe("ok");
  });
  it("does not let a browser draft unlock replays or another band's report", () => {
    localStorage.setItem(
      "k2-draft",
      JSON.stringify({ ...fresh("storm"), view: "success", n: 4 }),
    );
    expect(loadDraft("k2-draft", [])).toEqual(fresh());
    expect(loadDraft("g35-draft", ["normal"])).toEqual(fresh());
    localStorage.removeItem("k2-draft");
  });
});
