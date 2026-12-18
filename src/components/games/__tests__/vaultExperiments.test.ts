import { it, expect, describe } from "vitest";
import fc from "fast-check";
import { mesh, reading, wheels } from "@shared/progression/workshop";
import { grants, TRAIL } from "@shared/progression/lagoon";
import { finding, SAMPLES } from "@shared/progression/reedlight";
import { createSimState, step } from "@shared/greatwork-engine";
import { collide } from "@shared/greatwork-engine/__tests__/fixtures";
import { inspectCollision } from "../greatWork/transport/review";
import { comparePeek } from "../lupasLagoon/Bench";
import { referenceCards, testSignals, evaluateClues } from "../sparbots/model";
import { animals, practicePair, pairCounts } from "../lanternGrove/model";
import { jumpTrace, measureJump } from "../biotrail/model";
import {
  ghostLap,
  createRaceEngine,
  FIXED_STEP_SECONDS,
  type SteeringInput,
} from "../qualifyTuneRaceEngine";
import { upperForecast } from "../fastLaneForecast";
import { bestLanes } from "../FastLaneGame";
import { safeRoutes, MAPS_k2 } from "../MazeMapsGame";
import { MAPS_G3_5 } from "../gradeBandContent";
import { repeatForward, countForwardSteps } from "../TankTrekGame";
import { changedBend, recordTrackTrial, replayPath } from "../trackTrial";
import { starterTrack, type TrackPiece } from "../trackMakerModel";
import { suggestReply, type DuetLayers } from "../echoAvenue/echoAvenueModel";
import {
  freshGrid,
  tapCell,
  simulateTick,
  TICKS_PER_RUN,
} from "../../waterworks/waterworksSim";
import { firstFlood, replayGate } from "../../waterworks/WaterworksGame";
import { starterRecipe, computeStats } from "../../biomeBuddy/biomeBuddyModel";
import { movementPair } from "../../biomeBuddy/WaterExperiment";

describe("Advanced bridges", () => {
  it("compares every accepted Peek Point layout with just the measurements removed", () => {
    const point = TRAIL.find((x) => x.id === "point")!;
    const codes = ["F", "S", "P", "_"];
    const accepted = codes
      .flatMap((a) => codes.flatMap((b) => codes.map((c) => a + b + c)))
      .filter((path) => grants(point, point.targets[0], path));
    expect(accepted).toHaveLength(16);
    expect(
      accepted.filter((code) => {
        const { withPeek, withoutPeek } = comparePeek(0, code);
        return withPeek !== withoutPeek;
      }),
    ).toEqual(["SPS"]);
    expect(comparePeek(0, "SPS")).toEqual({ withPeek: 0.5, withoutPeek: 0 });
    expect(comparePeek(0, "PS_")).toEqual({ withPeek: 0.5, withoutPeek: 0.5 });
  });
  it("keeps the paired evidence rule distinct from the final window", () => {
    const pairs = SAMPLES.mixed.k2;
    expect(finding(pairs.slice(0, 3))).toBe("close");
    expect(finding(pairs.slice(2, 3))).toBe("reed");
    expect(finding(pairs.slice(0, 4))).toBe("reed");
  });
  it("measures the same held jumps as the platform game", () => {
    for (const move of ["spring", "glide"] as const) {
      const { trace, height, time } = jumpTrace(move);
      expect(trace[0]).toBe(0);
      expect(trace.at(-1)).toBe(0);
      expect(Math.round(Math.max(...trace))).toBe(height);
      expect(Number(((trace.length - 1) / 60).toFixed(2))).toBe(time);
      expect(measureJump(move)).toEqual({ height, time });
    }
    expect(measureJump("spring")).toEqual({ height: 122, time: 0.88 });
    expect(measureJump("glide")).toEqual({ height: 82, time: 1.27 });
  });
  it("freezes the same nine signals across the change and isolates the six new pairs", () => {
    const cards = referenceCards(3);
    const first = testSignals(cards, 3, 0),
      second = testSignals(cards, 3, 1);
    expect(first.map((r) => r.pose.move)).toEqual(
      second.map((r) => r.pose.move),
    );
    expect(first.filter((x) => !x.seen && x.pose.correct)).toHaveLength(6);
    expect(second.filter((x) => !x.seen && x.pose.correct)).toHaveLength(0);
    expect(evaluateClues(cards, 3, 0).pose).toBe(9);
    expect(evaluateClues(cards, 3, 1).pose).toBe(0);
    expect(
      testSignals(
        first.map(({ signal }, i) => ({ ...cards[0], ...signal, id: i + 1 })),
        3,
        0,
      ).every((r) => r.seen),
    ).toBe(true);
  });
  it("distinguishes repeated test pairs from the final unseen pair", () => {
    expect(pairCounts([0, 1, 2, 3, 5, 4, 8, 6, 7, 9, 9])).toEqual({
      distinct: 4,
      repeated: 2,
    });
    expect(practicePair([0, 1, 2, 3], animals[4])).toBe(true);
    expect(practicePair([0, 1, 2, 3, 4, 5, 6, 7, 8], animals[9])).toBe(false);
  });
});
describe("Controlled replays", () => {
  it("keeps output turns fixed for every middle size and fixed endpoints", () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...wheels),
        fc.constantFrom(...wheels),
        (a, b) => wheels.every((idler) => mesh([a, idler, b])[2] === a / b),
      ),
    );
    expect(([0, 1, 2] as const).map((i) => reading("toss", 60, i))).toEqual([
      6.9, 12, 13.9,
    ]);
  });
  it("expands the repeat as three regular steps or refuses the whole command", () => {
    const expanded = repeatForward(["LEFT"], 4);
    expect(expanded).toEqual(["LEFT", "FWD", "FWD", "FWD"]);
    expect(countForwardSteps(expanded)).toBe(3);
    expect(repeatForward(["LEFT"], 3)).toEqual(["LEFT"]);
  });
  it("avoids the next sweeper cell and counts wait as a real turn", () => {
    const map = {
      ...MAPS_k2.tutorial,
      rows: 1,
      cols: 3,
      orbs: [],
      walls: [],
      goal: [0, 2] as [number, number],
      sweepers: [
        {
          id: "x",
          type: "line",
          startIndex: 0,
          loop: [
            [0, 2],
            [0, 1],
            [0, 2],
          ] as [number, number][],
        },
      ],
    };
    expect(safeRoutes(map, [0, 0], new Set(), {})).toMatchObject({
      first: "wait",
      turn: 3,
      after: 3,
    });
    expect(
      safeRoutes({ ...map, walls: [[0, 1]] }, [0, 0], new Set(), {}),
    ).toBeNull();
  });
  it("finds a step from the starting square for both sets of boards", () => {
    for (const map of [
      ...Object.values(MAPS_k2),
      ...Object.values(MAPS_G3_5),
    ]) {
      const route = safeRoutes(map, map.start, new Set(), {});
      expect(route, map.id).toBeTruthy();
    }
  });
  it("rotates all winning lanes, including ties", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 12 }),
        fc.integer({ min: 0, max: 2 }),
        (round, n) => {
          const first = bestLanes(upperForecast("challenge", round, 0));
          return (
            bestLanes(upperForecast("challenge", round, n))
              .map((k) => (k + n) % 3)
              .sort()
              .join() === first.join()
          );
        },
      ),
    );
  });
  it("reproduces qualifying across multiple taps on a tick and variable frame times", () => {
    for (const band of ["k2", "g3_5"] as const) {
      const engine = createRaceEngine(null, band),
        events: SteeringInput[] = [];
      let frame = 0;
      while (!engine.finished) {
        if (frame % 41 === 0)
          for (const dir of [-1, 1, 1] as const) {
            events.push({ dir, step: engine.steps });
            engine.steer(dir);
          }
        engine.advance(FIXED_STEP_SECONDS * ((frame++ % 3) + 1));
      }
      const replay = ghostLap(events, null, band);
      expect(replay.metrics).toEqual(engine.result());
      expect(replay.frames.at(-1)?.time).toBe(engine.result().time);
      const changed = ghostLap(events, "steering", band).metrics;
      expect(changed.bumps).toBe(engine.result().bumps);
      expect(changed.time).toBe(engine.result().time);
    }
  });
  it("validates notebook routes and identifies equal-length rides with different bends", () => {
    const a = starterTrack(),
      b: TrackPiece[] = [
        a[0],
        { ...a[1], type: "gentleCurve", rot: 270 },
        { ...a[2], x: 2, y: 2 },
      ];
    const saved = recordTrackTrial(b, 0);
    expect(replayPath(saved)).toEqual(b);
    expect(changedBend(a, b)).toEqual(b[1]);
    expect(replayPath({ ...saved, route: "{" })).toBeNull();
    expect(
      replayPath({
        ...saved,
        route: JSON.stringify([
          [1, 3, "start", 0],
          [2, 3, "straight", 90],
          [3, 3, "finish", 0],
        ]),
      }),
    ).toBeNull();
  });
  it("locates both responsible arms at the first collision without updating a run", () => {
    const { level, program } = collide();
    const before = step(createSimState(level, program));
    expect(inspectCollision(before)).toBeNull();
    const result = step(before),
      history = inspectCollision(result)!;
    expect([...history.parts].sort()).toEqual([1, 2]);
    expect(history.frames.map((s) => s.tick)).toEqual([0, 1, 2]);
    expect(history.frames[1]).toEqual(before);
    expect(result.error?.kind).toBe("collision");
  });
  it("uses a repeated beat pair and leaves occupied slots alone", () => {
    const loop: DuetLayers = {
      lead: [
        { t: 0, soundId: "step" },
        { t: 1, soundId: "clap" },
        { t: 2, soundId: "step" },
        { t: 4, soundId: "step" },
        { t: 5, soundId: "clap" },
      ],
      partner: [],
    };
    expect(suggestReply(loop, 8)?.reply).toEqual({ t: 6, soundId: "step" });
    expect(
      suggestReply({ ...loop, lead: loop.lead.slice(0, 4) }, 8),
    ).toBeNull();
    expect(
      suggestReply({ ...loop, partner: [{ t: 6, soundId: "step" }] }, 8),
    ).toBeNull();
    expect(loop.partner).toEqual([]);
  });
  it("changes one gate with the rain fixed and highlights the first flooded cell", () => {
    const start = tapCell(
      tapCell(tapCell(freshGrid("k2"), 4, 3, "erase"), 4, 1, "gate"),
      4,
      2,
      "field",
    );
    const frames = [start];
    for (let i = 0; i < TICKS_PER_RUN; i++)
      frames.push(simulateTick(frames[i], true));
    const first = firstFlood(frames);
    expect(first).toBeGreaterThan(0);
    expect(frames[first][4][2].flooded).toBe(true);
    expect(frames[first - 1][4][2].flooded).toBe(false);
    const replay = replayGate(start, true, 4, 1);
    expect(replay).toHaveLength(17);
    expect(firstFlood(replay)).toBe(-1);
    expect(start[4][1].gateOpen).toBe(true);
  });
  it("locks every other trait and recalculates the two habitat effects", () => {
    const base = starterRecipe("water");
    const [fins, feet] = movementPair(base, "water");
    expect({ ...fins.traits, movement: "webbed_feet" }).toEqual(feet.traits);
    expect(computeStats(fins).agility).toBeGreaterThan(
      computeStats(feet).agility,
    );
    const [a, b] = movementPair(base, "earth");
    expect(computeStats(a).agility).toBeLessThan(computeStats(b).agility);
    expect(base).toEqual(starterRecipe("water"));
  });
});
