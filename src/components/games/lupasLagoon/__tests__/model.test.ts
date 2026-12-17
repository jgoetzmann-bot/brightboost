import { describe, expect, it } from "vitest";
import {
  FAR_LIGHT,
  MAX_TALLY,
  MIN_BEADS,
  TRAIL,
  amplitudes,
  answerLupa,
  applyMatrix,
  bet,
  can,
  chanceOfOne,
  chanceOfOneNow,
  charms,
  checkLagoonEvidence,
  decodePath,
  defend,
  donePlaces,
  encodePath,
  evidence,
  finishResult,
  fresh,
  goBack,
  grants,
  guess,
  keep,
  lagoonDraw,
  left,
  outcomesOf,
  parse,
  place,
  restart,
  send,
  sendBead,
  settle,
  shown,
  stationsFor,
  storageKey,
  swap,
  tally,
  temper,
  trailDone,
  turn,
  undo,
  walk,
  wishCount,
  wonder,
  type Bead,
  type Draft,
  type LagoonBand,
  type Outcomes,
  type Station,
} from "../model";
import {
  PLACES,
  PLACE_ORDER,
  START,
  canVisit,
  nextPlace,
  route,
  walkable,
  type PlaceId,
} from "../world";

import { SOLUTIONS, playTrail } from "./play";

const BEADS: Bead[] = ["zero", "one", "plus", "minus"];
const path = (code: string) => decodePath(code)!;
const close = (a: number, b: number) => Math.abs(a - b) < 1e-12;
/** Same state up to a global sign. */
const sameState = (a: [number, number], b: [number, number]) =>
  (close(a[0], b[0]) && close(a[1], b[1])) ||
  (close(a[0], -b[0]) && close(a[1], -b[1]));

function everyPath(station: Station): string[] {
  const letters = ["_", "F", "S", "P"];
  let codes = [""];
  for (let i = 0; i < station.slots; i++)
    codes = codes.flatMap((c) => letters.map((l) => c + l));
  return codes;
}
const waysTo = (station: Station, j: number) =>
  everyPath(station).filter((code) =>
    grants(station, station.targets[j], code),
  );

describe("Lupa's Lagoon science model", () => {
  it("matches the X and H matrices on all four states", () => {
    for (const bead of BEADS)
      for (const stone of ["flip", "swirl"] as const)
        expect(
          sameState(
            applyMatrix(amplitudes(bead), stone),
            amplitudes(turn(bead, stone)),
          ),
        ).toBe(true);
  });

  it("undoes itself when the same stone is used twice", () => {
    for (const bead of BEADS)
      for (const stone of ["flip", "swirl"] as const) {
        expect(turn(turn(bead, stone), stone)).toBe(bead);
        const twice = applyMatrix(applyMatrix(amplitudes(bead), stone), stone);
        expect(sameState(twice, amplitudes(bead))).toBe(true);
      }
  });

  it("reads each state with the Born rule", () => {
    for (const bead of BEADS) {
      const [, one] = amplitudes(bead);
      expect(close(one * one, chanceOfOneNow(bead))).toBe(true);
    }
  });

  it("gives the exact chance of a 1 for ordered paths", () => {
    const cases: Array<[0 | 1, string, number]> = [
      [0, "___", 0],
      [0, "F", 1],
      [0, "FF_", 0],
      [0, "FFF", 1],
      [0, "S_", 0.5],
      [0, "SS_", 0],
      [0, "FS", 0.5],
      [0, "SF", 0.5],
      [0, "SSF", 1],
      [0, "FSS", 1],
      [0, "SFS", 0],
      [1, "___", 1],
      [1, "SS_", 1],
      [1, "SFS", 1],
      [1, "SSF", 0],
      [1, "S__", 0.5],
    ];
    for (const [start, code, chance] of cases)
      expect(chanceOfOne(start, path(code))).toBe(chance);
  });

  it("treats a look part-way as a step that can change the ending", () => {
    expect(outcomesOf(0, path("S_S"))).toBe("zero");
    expect(outcomesOf(0, path("SPS"))).toBe("both");
    expect(chanceOfOne(0, path("SPS"))).toBe(0.5);
    // Looking at a settled bead leaves it as it was.
    expect(outcomesOf(0, path("P_F"))).toBe("one");
    expect(outcomesOf(1, path("PP_"))).toBe("one");
    expect(outcomesOf(0, path("FPF"))).toBe("zero");
    // A second look repeats the first.
    for (let bead = 0; bead < 200; bead++) {
      const run = sendBead(0, path("SPP"), 99, bead);
      expect(run.peeks[2]).toBe(run.peeks[1]);
      expect(run.result).toBe(run.peeks[1]);
    }
  });

  it("tells the two swirled states apart with one more Swirl", () => {
    expect(chanceOfOneNow("plus")).toBe(chanceOfOneNow("minus"));
    expect(turn("plus", "swirl")).toBe("zero");
    expect(turn("minus", "swirl")).toBe("one");
    expect(outcomesOf(0, path("S_"))).toBe(outcomesOf(0, path("FS")));
    expect(outcomesOf(0, path("S_S"))).not.toBe(outcomesOf(0, path("FSS")));
  });

  it("replays the same beads from the same seed and bead number", () => {
    for (let bead = 0; bead < 50; bead++)
      expect(sendBead(0, path("SPS"), 2026, bead)).toEqual(
        sendBead(0, path("SPS"), 2026, bead),
      );
    const a = Array.from(
      { length: 64 },
      (_, n) => sendBead(0, path("S"), 1, n).result,
    );
    const b = Array.from(
      { length: 64 },
      (_, n) => sendBead(0, path("S"), 2, n).result,
    );
    expect(a).not.toEqual(b);
    expect(lagoonDraw(5, 0, 0)).toBe(lagoonDraw(5, 0, 0));
    for (let n = 0; n < 500; n++) {
      const u = lagoonDraw(n * 7919, n, n % 5);
      expect(u).toBeGreaterThanOrEqual(0);
      expect(u).toBeLessThan(1);
    }
  });

  it("never shows a reading the stones rule out", () => {
    for (const station of [...TRAIL, FAR_LIGHT.k2, FAR_LIGHT.g3_5])
      for (const code of everyPath(station)) {
        const truth = outcomesOf(station.start, path(code));
        for (let bead = 0; bead < 12; bead++) {
          const { result } = sendBead(station.start, path(code), 31337, bead);
          if (truth === "zero") expect(result).toBe(0);
          if (truth === "one") expect(result).toBe(1);
        }
      }
  });

  it("keeps an even path near even over many beads", () => {
    for (const seed of [1, 77, 4242, 4294967295]) {
      let ones = 0;
      for (let bead = 0; bead < 4000; bead++)
        ones += sendBead(0, path("S"), seed, bead).result;
      // Five standard deviations of a fair split of 4,000 is about 158.
      expect(Math.abs(ones - 2000)).toBeLessThan(160);
    }
  });

  it("round-trips path codes and rejects anything else", () => {
    for (const code of ["", "_", "F", "SPS", "F_S_"])
      expect(encodePath(path(code))).toBe(code);
    for (const bad of ["X", "FSPSF", "f", "S S", "S\n"])
      expect(decodePath(bad)).toBeNull();
  });
});

describe("Lupa's Lagoon trail", () => {
  it("offers at least two stone orders for every wish after the landing", () => {
    const distinct = (codes: string[]) =>
      new Set(codes.map((c) => c.replace(/_/g, ""))).size;
    expect(waysTo(TRAIL[0], 0)).toEqual(["F"]);
    for (const station of TRAIL.slice(1, 5))
      expect(distinct(waysTo(station, 0))).toBeGreaterThanOrEqual(2);
    const bridge = TRAIL[5];
    expect(waysTo(bridge, 0).sort()).toEqual(["FSS", "SSF"]);
    expect(waysTo(bridge, 1)).toEqual(["SFS"]);
    for (const band of ["k2", "g3_5"] as const)
      FAR_LIGHT[band].targets.forEach((_, j) =>
        expect(distinct(waysTo(FAR_LIGHT[band], j))).toBeGreaterThanOrEqual(2),
      );
  });

  it("starts each place from a pictured path that still needs a change", () => {
    for (const station of [...TRAIL, FAR_LIGHT.k2, FAR_LIGHT.g3_5]) {
      expect(path(station.example)).toHaveLength(station.slots);
      const granted = station.targets.filter((target) =>
        grants(station, target, station.example),
      ).length;
      // The bridge shows one lamp lit and asks for the other.
      expect(granted).toBe(station.id === "bridge" ? 1 : 0);
    }
  });

  it("holds a wish to its stones: tray, exact set and needed stones", () => {
    const [, falls, , pool, point, bridge] = TRAIL;
    expect(grants(falls, falls.targets[0], "S__")).toBe(false);
    expect(grants(falls, falls.targets[0], "F_")).toBe(false);
    expect(grants(pool, pool.targets[0], "___")).toBe(false);
    expect(grants(pool, pool.targets[0], "FF_")).toBe(false);
    expect(grants(pool, pool.targets[0], "SFS")).toBe(true);
    expect(grants(point, point.targets[0], "S__")).toBe(false);
    expect(grants(point, point.targets[0], "PS_")).toBe(true);
    expect(grants(bridge, bridge.targets[0], "F__")).toBe(false);
    expect(grants(bridge, bridge.targets[1], "___")).toBe(false);
    expect(left(bridge, path("SS_"), "swirl")).toBe(0);
    expect(left(bridge, path("SS_"), "flip")).toBe(1);
    expect(left(bridge, path("___"), "peek")).toBe(0);
  });

  it("opens the map in order and lets either side go first", () => {
    const done = new Set<PlaceId>();
    expect(walkable(START, done)).toBe(true);
    expect(route(START, PLACES.falls, done)).toBeNull();
    expect(nextPlace(done)).toBe("landing");
    done.add("landing");
    expect(route(START, PLACES.falls, done)).not.toBeNull();
    expect(route(START, PLACES.sands, done)).not.toBeNull();
    expect(canVisit("pool", done)).toBe(false);
    done.add("sands");
    expect(canVisit("pool", done)).toBe(false);
    expect(nextPlace(done)).toBe("falls");
    done.add("falls");
    const steps = route(START, PLACES.pool, done)!;
    expect(steps[steps.length - 1]).toEqual(PLACES.pool);
    expect(route(START, PLACES.light, done)).toBeNull();
    for (const id of PLACE_ORDER) done.add(id);
    expect(route(START, PLACES.light, done)).not.toBeNull();
    expect(nextPlace(done)).toBeNull();
  });
});

describe("Lupa's Lagoon experiments", () => {
  it("lets K–2 change one slot, try it, and take a change back", () => {
    let d = fresh("k2", 3);
    const falls = 1;
    expect(d.stops[falls].now.path).toBe("FF_");
    d = send(d, "k2", falls)!.draft;
    d = send(d, "k2", falls)!.draft;
    expect(d.stops[falls].now.bits).toBe("00");
    const one = place(d, "k2", falls, 1, null);
    expect(one.stops[falls].now).toEqual({ path: "F__", bits: "" });
    // A second slot waits until the first change has been tried.
    expect(place(one, "k2", falls, 2, "flip")).toBe(one);
    // The same slot may change its mind.
    expect(place(one, "k2", falls, 1, "flip").stops[falls].now.path).toBe(
      "FF_",
    );
    // Undo brings back the earlier path and its readings.
    expect(undo(one, falls).stops[falls].now).toEqual({
      path: "FF_",
      bits: "00",
    });
    const sent = send(one, "k2", falls)!.draft;
    expect(sent.stops[falls].undo).toBeNull();
    expect(place(sent, "k2", falls, 2, "flip").stops[falls].now.path).toBe(
      "F_F",
    );
    // Older learners may change two stones and are told that they did.
    let g = fresh("g3_5", 3);
    g = place(place(g, "g3_5", falls, 1, null), "g3_5", falls, 0, null);
    expect(g.stops[falls].now.path).toBe("___");
    expect(wonder(g, "g3_5", falls)).toBe("bet");
    g = bet(g, falls, "zero");
    expect(wonder(g, "g3_5", falls)).toBe("twoChanged");
  });

  it("reorders stones with one swap and never exceeds the bridge's three", () => {
    let d = fresh("k2", 5);
    const bridge = 5;
    d = swap(d, "k2", bridge, 1, 2);
    expect(d.stops[bridge].now.path).toBe("SFS");
    expect(swap(d, "k2", bridge, 0, 1)).toBe(d);
    expect(place(d, "k2", bridge, 0, "flip")).toBe(d);
    const g = fresh("g3_5", 5);
    expect(place(g, "g3_5", bridge, 0, "flip")).toBe(g);
    expect(swap(g, "g3_5", bridge, 0, 1)).toBe(g);
  });

  it("asks grades 3–5 for a forecast before the first bead", () => {
    let d = fresh("g3_5", 11);
    expect(send(d, "g3_5", 0)).toBeNull();
    d = bet(d, 0, "one");
    d = send(d, "g3_5", 0)!.draft;
    // The forecast stays as made once beads are out.
    expect(bet(d, 0, "zero")).toBe(d);
    expect(d.stops[0].bet).toBe("one");
  });

  it("keeps the setup and never grants on a run of matching beads", () => {
    const sands = 2;
    // Find a stored seed whose first eight Swirl beads all match.
    let seed = 0;
    for (; seed < 5000; seed++) {
      const first = Array.from(
        { length: 8 },
        (_, n) => sendBead(0, path("S_"), seed, n).result,
      );
      if (new Set(first).size === 1) break;
    }
    expect(seed).toBeLessThan(5000);
    for (const band of ["k2", "g3_5"] as const) {
      let d = fresh(band, seed);
      d = place(d, band, sands, 0, "swirl");
      if (band === "g3_5") d = bet(d, sands, "both");
      for (let n = 0; n < 8; n++) d = send(d, band, sands)!.draft;
      const stop = d.stops[sands];
      expect(new Set(stop.now.bits).size).toBe(1);
      expect(shown(stop.now)).not.toBe("both");
      expect(can(stationsFor(band)[sands], stop.now)).toBe("both");
      expect(wonder(d, band, sands)).toBe("streak");
      const seen = shown(stop.now) as Outcomes;
      const wrong = settle(guess(d, sands, seen), band, sands);
      expect(wrong.stops[sands].solved).toEqual([null]);
      expect(wrong.stops[sands].now).toEqual(stop.now);
      expect(wonder(wrong, band, sands)).toBe("retrySeen");
      let right = guess(d, sands, "both");
      if (band === "g3_5") {
        // "I saw both" is not true of this tally, so it cannot defend the claim.
        const weak = settle(defend(right, sands, "sawBoth"), band, sands);
        expect(weak.stops[sands].solved).toEqual([null]);
        expect(wonder(weak, band, sands)).toBe("retryWhy");
        right = defend(right, sands, "open");
      }
      expect(settle(right, band, sands).stops[sands].solved).toEqual(["S_"]);
    }
  });

  it("needs enough beads and a true claim, whatever the readings were", () => {
    let d = fresh("k2", 1);
    d = place(d, "k2", 0, 0, "flip");
    d = send(d, "k2", 0)!.draft;
    expect(settle(guess(d, 0, "one"), "k2", 0).stops[0].solved).toEqual([null]);
    d = send(send(d, "k2", 0)!.draft, "k2", 0)!.draft;
    expect(d.stops[0].now.bits).toBe("111");
    expect(settle(guess(d, 0, "both"), "k2", 0).stops[0].solved).toEqual([
      null,
    ]);
    expect(settle(guess(d, 0, "one"), "k2", 0).stops[0].solved).toEqual(["F"]);
  });

  it("stops a tally at its bound and leaves the path in place", () => {
    let d = fresh("k2", 9);
    d = place(d, "k2", 2, 0, "swirl");
    for (let n = 0; n < MAX_TALLY; n++) d = send(d, "k2", 2)!.draft;
    expect(send(d, "k2", 2)).toBeNull();
    expect(tally(d.stops[2].now).total).toBe(MAX_TALLY);
    expect(d.stops[2].now.path).toBe("S_");
  });

  it("keeps a path, compares, and trades back without losing either", () => {
    let d = fresh("k2", 21);
    const pool = 3;
    d = send(
      send(send(d, "k2", pool)!.draft, "k2", pool)!.draft,
      "k2",
      pool,
    )!.draft;
    const before = d.stops[pool].now;
    d = keep(d, pool);
    d = place(d, "k2", pool, 1, "swirl");
    d = send(d, "k2", pool)!.draft;
    const after = d.stops[pool].now;
    expect(d.stops[pool].kept).toEqual(before);
    d = goBack(d, pool);
    expect(d.stops[pool].now).toEqual(before);
    expect(d.stops[pool].kept).toEqual(after);
    d = goBack(d, pool);
    expect(d.stops[pool].now).toEqual(after);
    expect(goBack(fresh("k2", 1), pool)).toEqual(fresh("k2", 1));
  });

  it("grows Lupa's charms from the learner's moves, not from results", () => {
    let d = fresh("k2", 13);
    expect(charms(d)).toEqual([]);
    d = send(d, "k2", 0)!.draft;
    expect(charms(d)).toEqual(["try"]);
    d = place(d, "k2", 0, 0, "flip");
    d = send(d, "k2", 0)!.draft;
    expect(charms(d)).toEqual(["try", "change"]);
    d = send(send(d, "k2", 0)!.draft, "k2", 0)!.draft;
    d = guess(d, 0, "zero");
    expect(charms(d)).toEqual(["try", "notice", "change"]);
    d = keep(d, 0);
    d = goBack(goBack(d, 0), 0);
    expect(charms(d)).toEqual(["try", "notice", "change", "keep", "back"]);
    expect(temper(d)).toBe("easy");
    expect(temper(answerLupa(d, "wait"))).toBe("patient");
    expect(temper(answerLupa(answerLupa(d, "peek"), "peek"))).toBe("curious");
  });

  it("gives ideas on the trail and only names the step at the Far Light", () => {
    let d = fresh("k2", 2);
    expect(wonder(d, "k2", 0)).toBe("send");
    d = send(d, "k2", 0)!.draft;
    expect(wonder(d, "k2", 0)).toBe("more");
    d = send(send(d, "k2", 0)!.draft, "k2", 0)!.draft;
    expect(wonder(d, "k2", 0)).toBe("ask");
    expect(wonder(guess(d, 0, "one"), "k2", 0)).toBe("retryStones");
    expect(wonder(guess(d, 0, "zero"), "k2", 0)).toBe("notYet");
    // Calm Pool with no Swirl left names the missing stone.
    let p = fresh("k2", 2);
    p = place(p, "k2", 3, 0, null);
    for (let n = 0; n < 3; n++) p = send(p, "k2", 3)!.draft;
    expect(wonder(guess(p, 3, "zero"), "k2", 3)).toBe("needStone");
    expect(wonder(guess(p, 3, "zero"), "k2", 3, true)).toBe("notYet");
    expect(wonder(guess(p, 3, "one"), "k2", 3, true)).toBe("retry");
  });
});

describe("Lupa's Lagoon drafts and evidence", () => {
  it("plays both bands to accepted evidence by more than one route", () => {
    for (const band of ["k2", "g3_5"] as const) {
      const d = playTrail(band);
      expect(trailDone(d)).toBe(true);
      expect(evidence(d, band)).toBeNull();
      const done = { ...d, reflection: "order" as const };
      const proof = evidence(done, band)!;
      expect(proof.solved).toHaveLength(wishCount(band));
      expect(checkLagoonEvidence(proof)).toBe("ok");
      expect(finishResult(done, band)).toMatchObject({
        gameKey: "lupas_lagoon",
        score: 1,
        total: 1,
        streakMax: 0,
        roundsCompleted: 7,
      });
      expect(parse(JSON.stringify(done), band)).toEqual(done);
    }
    expect(SOLUTIONS.k2).not.toEqual(SOLUTIONS.g3_5.slice(0, 6));
  });

  it("gives the same evidence whatever the beads happened to show", () => {
    const a = evidence({ ...playTrail("k2", 1), reflection: "peek" }, "k2")!;
    const b = evidence(
      { ...playTrail("k2", 123456), reflection: "peek" },
      "k2",
    )!;
    expect(a.solved).toEqual(b.solved);
    // The readings behind that evidence were not the same.
    const readings = (seed: number) =>
      playTrail("k2", seed)
        .stops.map((stop) => stop.now.bits)
        .join("|");
    expect(readings(1)).not.toBe(readings(123456));
  });

  it("rejects evidence whose paths do not grant their wishes", () => {
    const proof = evidence(
      { ...playTrail("g3_5"), reflection: "again" },
      "g3_5",
    )!;
    expect(
      checkLagoonEvidence({ ...proof, solved: proof.solved.slice(1) }),
    ).toBe("wrongCount");
    const forged = [...proof.solved];
    forged[3] = "S__";
    expect(checkLagoonEvidence({ ...proof, solved: forged })).toBe("wrongPath");
    expect(checkLagoonEvidence({ ...proof, band: "k2" })).toBe("wrongCount");
    expect(checkLagoonEvidence({ ...proof, v: 2 as 1 })).toBe("wrongVersion");
    // The pictured starting paths are not answers.
    const examples = stationsFor("k2").flatMap((s) =>
      s.targets.map(() => s.example),
    );
    expect(
      checkLagoonEvidence({ ...proof, band: "k2", solved: examples }),
    ).toBe("wrongPath");
  });

  it("restores only a sound draft for the same band", () => {
    const d = { ...playTrail("k2"), reflection: "order" as const };
    const raw = JSON.stringify(d);
    expect(parse(raw, "k2")).toEqual(d);
    expect(parse(raw, "g3_5")).toBeNull();
    expect(storageKey("student:a", "k2")).not.toBe(
      storageKey("student:a", "g3_5"),
    );
    expect(storageKey("student:a", "k2")).not.toBe(
      storageKey("student:b", "k2"),
    );
    const f = fresh("k2", 4);
    const broken: unknown[] = [
      { ...f, v: 2 },
      { ...f, extra: true },
      { ...f, seed: -1 },
      { ...f, sent: 1.5 },
      { ...f, reflection: "order" },
      { ...f, credited: true },
      { ...f, shells: [0, 0] },
      { ...f, ways: ["falls:XYZ"] },
      // A wish marked answered by a path that does not grant it.
      { ...f, stops: f.stops.map((s, i) => (i ? s : { ...s, solved: ["_"] })) },
      // A later place answered while the tide still covers it.
      {
        ...f,
        stops: f.stops.map((s, i) => (i === 3 ? { ...s, solved: ["SS_"] } : s)),
      },
      // A path that does not fit the place.
      {
        ...f,
        stops: f.stops.map((s, i) =>
          i ? s : { ...s, now: { path: "FF", bits: "" } },
        ),
      },
      {
        ...f,
        stops: f.stops.map((s, i) =>
          i ? s : { ...s, now: { path: "F", bits: "012" } },
        ),
      },
    ];
    for (const bad of broken)
      expect(parse(JSON.stringify(bad), "k2")).toBeNull();
    expect(parse("x".repeat(8193), "k2")).toBeNull();
    expect(parse(null, "k2")).toBeNull();
    expect(parse("{", "k2")).toBeNull();
    // Standing on water is put back at the start rather than thrown away.
    expect(parse(JSON.stringify({ ...f, where: [0, 0] }), "k2")!.where).toEqual(
      [START[0], START[1]],
    );
  });

  it("walks only where the tide allows and picks up each keepsake once", () => {
    let d = fresh("k2", 8);
    expect(walk(d, PLACES.falls)).toBe(d);
    d = walk(d, [6, 8]);
    d = walk(d, [7, 8]);
    expect(d.shells).toEqual([0]);
    d = walk(walk(d, [6, 8]), [7, 8]);
    expect(d.shells).toEqual([0]);
    expect(donePlaces(d).size).toBe(0);
  });
});
