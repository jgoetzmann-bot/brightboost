import { describe, expect, it } from "vitest";
import {
  animals,
  classify,
  fresh,
  parse,
  available,
  keep,
  route,
  examples,
} from "../model";
describe("Lantern Grove", () => {
  it("separates a misleading coat from a useful crown and never trains on the test friend", () => {
    expect(classify([0, 1], animals[3], "coat").lamp).toBe("sun");
    expect(classify([0, 1, 3], animals[3], "crown").matches).toEqual([1]);
    expect(classify([0, 1], animals[3], "crown").lamp).toBe("moon");
    expect(classify([0, 1, 3], animals[0], "coat").lamp).toBe("moon");
    expect(classify([0, 1, 3], animals[6], "coat").lamp).toBe(null);
  });
  it("asks when examples are missing, then improves only with a relevant example", () => {
    expect(classify([0, 1, 7], animals[6], "crown").lamp).toBe(null);
    expect(classify([0, 1, 8], animals[6], "crown").lamp).toBe(animals[6].lamp);
    expect(classify([0, 1, 8], animals[9], "crown").lamp).toBe(animals[9].lamp);
  });
  it("permits either starting order and keeps the discovery separate from credit", () => {
    let s = fresh();
    expect(available(s)).toEqual([0, 1]);
    expect(keep(s, 9)).toEqual(s);
    for (const id of [1, 0, 2, 3, 5, 4]) s = keep(s, id);
    expect(route(s)).toBe(2);
    expect(available(s)).toEqual([6]);
    s = { ...s, asked: true };
    expect(available(s)).toEqual([7, 8]);
    s = keep(s, 7);
    expect(available(s)).toEqual([8]);
    s = keep(s, 8);
    expect(available(s)).toEqual([6]);
    s = keep(s, 6);
    expect(available(s)).toEqual([9]);
    expect(examples(s)).toEqual([1, 0, 7, 8]);
    s = keep(s, 9);
    expect(s.found.length).toBe(10);
    expect(parse(JSON.stringify(s))).toEqual(s);
    for (const bad of [
      { found: [9] },
      { found: [1, 1] },
      { found: [0, 1, 2, 3, 4, 5, 6] },
      { found: [-1] },
      { follower: 9 },
      { v: 3 },
      { notes: "hidden" },
    ])
      expect(parse(JSON.stringify({ ...fresh(), ...bad }))).toBeNull();
    expect(parse("x".repeat(4097))).toBeNull();
  });
});

it("holds out a new coat for the last friend, with an answer from the crown only", () => {
  const guide = [0, 1, 7, 8];
  const last = animals[9];
  expect(classify(guide, last, "crown").lamp).toBe(last.lamp);
  expect(classify(guide, last, "coat")).toEqual({ matches: [], lamp: null });
});
