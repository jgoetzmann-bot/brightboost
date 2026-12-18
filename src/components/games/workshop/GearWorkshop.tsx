import { Experiment } from "../shared/Experiment";
import { useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  fromPair,
  gearRounds,
  mesh,
  pace,
  partnerGoals,
  ratioLabel,
  repairs,
  train,
  wheels,
  type Machine as Layout,
  type Pair,
  type Wheel,
  type WorkshopBand,
} from "@shared/progression/workshop";
import GameShell, { type GameResult } from "../shared/GameShell";
import { PracticeTools } from "../shared/PracticeTools";
import { WorkshopSave } from "./WorkshopSave";
import { Machine, Piece } from "./Machine";
import "./workshop.css";

function useWords() {
  const { t } = useTranslation();
  return (key: string, options = {}) => t("workshop." + key, options);
}

function Tray({
  chosen,
  tried = [],
  pick,
  locked = false,
}: {
  chosen: Wheel | null;
  tried?: Wheel[];
  pick: (wheel: Wheel, keyboard: boolean) => void;
  locked?: boolean;
}) {
  const tr = useWords();
  return (
    <div className="ws-row ws-tray">
      {wheels.map((n) => (
        <button
          key={n}
          aria-pressed={chosen === n}
          disabled={locked}
          onClick={(e) => pick(n, e.detail === 0)}
        >
          <Piece n={n} />
          {tr("teeth", { n })}
          {tried.includes(n) && <small>↻ {tr("tried")}</small>}
        </button>
      ))}
    </div>
  );
}

function Repair({
  layout,
  upper,
  reduced,
  success,
  partner = false,
  index = 0,
}: {
  layout: Layout;
  upper: boolean;
  reduced: boolean;
  success: (tries: number) => void;
  partner?: boolean;
  index?: number;
}) {
  const tr = useWords();
  const [selected, setSelected] = useState<Wheel | null>(null);
  const [predict, setPredict] = useState("");
  const [tested, setTested] = useState<Wheel | null>(null);
  const [tried, setTried] = useState<Wheel[]>([]);
  const [tries, setTries] = useState(0);
  const gap = useRef<HTMLButtonElement>(null);
  const actual = tested ? mesh(train(layout, tested))[2] : 0;
  const solved = actual === layout.goal;
  const { t } = useTranslation();
  const aim = tr("bell", { n: ratioLabel(layout.goal) });
  const simpleGoal = !upper
    ? tr(layout.goal === 1 ? "one" : layout.goal === 2 ? "two" : "half")
    : "";
  const guide = tr(layout.gap === 0 ? "driveGap" : "endGap", {
    first: layout.drive,
    middle: layout.middle,
  });
  const hint = tr("hint");
  const direction = tr(pace(actual));
  const observation =
    tr("turns", { n: ratioLabel(actual) }) + " · " + direction;
  const lesson = tr(tried.length ? "debug" : index % 2 ? "pattern" : "test");
  const prompt = partner ? tr("partner") : tr("mission", { n: index + 1 });
  const feedback = solved
    ? lesson
    : actual > layout.goal
      ? tr("tooFast")
      : tr("tooSlow");
  const planned = upper
    ? tr("predicted", { speed: tr(predict || "same") })
    : "";
  const ready = !!selected && (!upper || !!predict);
  function remove() {
    setTested(null);
    setPredict("");
    setSelected(null);
  }
  function place() {
    if (!selected || !ready || tested) return;
    setTested(selected);
    setTries((previous) => previous + 1);
    if (
      mesh(train(layout, selected))[2] !== layout.goal &&
      !tried.includes(selected)
    )
      setTried([...tried, selected]);
  }
  return (
    <>
      <header>
        <div>
          <small>{prompt}</small>
          <h2>🔔 {aim}</h2>
          {simpleGoal && (
            <small>
              {simpleGoal}{" "}
              {layout.goal === 1 ? "↻" : layout.goal === 2 ? "↻ ↻" : "◐"}
            </small>
          )}
        </div>
        <PracticeTools
          text={[
            prompt,
            aim,
            simpleGoal,
            guide,
            tested ? observation : tr("placeHelp"),
            tested ? feedback : upper ? tr("predictGear") : "",
            tested && !solved ? hint : "",
          ].join(". ")}
        />
      </header>
      <p>{guide}</p>
      <div className="ws-assembly">
        {!tested && (
          <div className="ws-column">
            <Tray
              chosen={selected}
              tried={tried}
              pick={(n, keyboard) => {
                setSelected(n);
                setPredict("");
                if (keyboard && !upper) gap.current?.focus();
              }}
            />
            {upper && (
              <fieldset>
                <legend>{tr("predictGear")}</legend>
                <div className="ws-row">
                  {["slow", "same", "fast"].map((word, i) => (
                    <button
                      key={word}
                      disabled={!selected}
                      aria-pressed={predict === word}
                      onClick={(e) => {
                        setPredict(word);
                        if (e.detail === 0) gap.current?.focus();
                      }}
                    >
                      {["<", "=", ">"][i]} {tr(word)}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            <p role="status">
              {tr(!selected ? "pickGear" : ready ? "nowDrop" : "nowPredict")}
            </p>
          </div>
        )}
        <Machine
          layout={layout}
          wheel={tested}
          reduced={reduced}
          run={!!tested}
        >
          {!tested && (
            <button
              ref={gap}
              aria-disabled={!ready}
              aria-label={tr("place")}
              onClick={place}
            >
              {ready ? "↓" : "?"}
            </button>
          )}
        </Machine>
      </div>
      {tested && (
        <>
          <div role="status" className="ws-panel">
            <h3>
              {solved ? "🔔" : "↻"} {observation}
            </h3>
            {upper && <p>{planned}</p>}
            <p>{feedback}</p>
            {!solved && <p>{hint}</p>}
            {solved && tested && (
              <Experiment title={t("vault.swap")}>
                <GearLab layout={layout} wheel={tested} />
              </Experiment>
            )}
          </div>
          {solved ? (
            <button className="ws-go" onClick={() => success(tries)}>
              {tr(partner ? "compare" : index === 6 ? "build" : "next")} →
            </button>
          ) : (
            <button onClick={remove}>{tr("takeOut")}</button>
          )}
        </>
      )}
    </>
  );
}

function Maker({
  band,
  reduced,
  finish,
}: {
  band: WorkshopBand;
  reduced: boolean;
  finish: () => void;
}) {
  const tr = useWords();
  const [pair, setPair] = useState<Pair>({
    v: 1,
    band,
    drive: 16,
    goal: 2,
    fault: 12,
    fix: null,
  });
  const [state, setState] = useState<"edit" | "inspect" | "partner" | "fixed">(
    "edit",
  );
  const [bonus, setBonus] = useState(false);
  const [caught, setCaught] = useState(0);
  const layout = fromPair(pair);
  const answers = repairs(layout);
  const issue = !answers.length
    ? "impossible"
    : answers[0] === pair.fault
      ? "works"
      : "ready";
  const original = mesh(train(layout, pair.fault))[2];
  const originalText =
    tr("teeth", { n: pair.fault }) +
    " · " +
    tr("turns", { n: ratioLabel(original) });
  const goal = tr("bell", { n: ratioLabel(pair.goal) });
  const inspect = state === "inspect";
  const fixed = state === "fixed";
  function edit(p: Partial<Pair>) {
    setState("edit");
    setPair({ ...pair, ...p, fix: null });
  }
  if (state === "partner")
    return (
      <>
        <p>
          {tr("before")} · {originalText}
        </p>
        <Repair
          partner
          layout={layout}
          upper={band === "g3_5"}
          reduced={reduced}
          success={() => {
            setPair({ ...pair, fix: answers[0] });
            setState("fixed");
          }}
        />
        <button onClick={() => setState("inspect")}>{tr("back")}</button>
      </>
    );
  return (
    <>
      <header>
        <div>
          <small>7 / 7 ✓</small>
          <h2>{tr(fixed ? "compare" : "build")}</h2>
        </div>
        <PracticeTools
          text={[
            tr("make"),
            goal,
            inspect ? tr(issue) : "",
            fixed ? tr("debug") : "",
          ].join(". ")}
        />
      </header>
      {!fixed && (
        <>
          <p>{tr("make")}</p>
          <fieldset>
            <legend>{tr("drive")}</legend>
            <Tray chosen={pair.drive} pick={(drive) => edit({ drive })} />
          </fieldset>
          <fieldset>
            <legend>{tr("bellGoal")}</legend>
            <div className="ws-row">
              {partnerGoals.map((goal) => (
                <button
                  key={goal}
                  aria-pressed={goal === pair.goal}
                  onClick={() => edit({ goal })}
                >
                  🔔 {ratioLabel(goal)}×
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>{tr("wrongEnd")}</legend>
            <Tray chosen={pair.fault} pick={(fault) => edit({ fault })} />
          </fieldset>
          <button className="ws-go" onClick={() => setState("inspect")}>
            {tr("testMachine")}
          </button>
        </>
      )}
      {(inspect || fixed) && (
        <>
          <h3>{goal}</h3>
          <div className="ws-column">
            <p>
              {tr("before")} · {originalText}
            </p>
            <Machine layout={layout} wheel={pair.fault} reduced={reduced} run />
            {fixed && (
              <>
                <p>
                  {tr("after")} · {tr("teeth", { n: pair.fix })} ·{" "}
                  {tr("turns", { n: ratioLabel(pair.goal) })}
                </p>
                <Machine
                  layout={layout}
                  wheel={pair.fix}
                  reduced={reduced}
                  run
                />
              </>
            )}
          </div>
          <p role="status">{tr(fixed ? "debug" : issue)}</p>
          {issue === "ready" && (
            <button className="ws-go" onClick={() => setState("partner")}>
              {tr("pass")}
            </button>
          )}
          {fixed && <button onClick={() => edit({})}>{tr("revise")}</button>}
        </>
      )}
      <WorkshopSave
        value={pair}
        restore={(p) => {
          setPair(p);
          setState(p.fix ? "fixed" : "inspect");
        }}
        canSave={state !== "edit" && issue === "ready"}
      />
      {!reduced && (
        <>
          <button aria-pressed={bonus} onClick={() => setBonus(!bonus)}>
            {tr(bonus ? "stopBonus" : "bonus")}
          </button>
          {bonus && (
            <div className="ws-bonus">
              <span aria-live="polite">✓ {caught}</span>
              <button
                key={caught}
                aria-label={tr("catch")}
                style={{ left: 12 + ((caught * 27) % 63) + "%" }}
                onClick={() => setCaught((c) => c + 1)}
              >
                <Piece n={wheels[caught % 3]} />
              </button>
            </div>
          )}
        </>
      )}
      <button className="ws-go" onClick={finish}>
        {tr("finish")}
      </button>
    </>
  );
}

function Workshop({
  band,
  reduced,
  onFinish,
}: {
  band: WorkshopBand;
  reduced: boolean;
  onFinish: (r: GameResult) => void;
}) {
  const [round, setRound] = useState(0);
  const [runs, setRuns] = useState<number[]>([]);
  const rounds = gearRounds(band);
  const upper = band === "g3_5";
  function finish() {
    const count = rounds.length;
    // K–2 earns credit for debugging. In grades 3–5 the machine is still
    // repairable without a time limit and the report reflects every placement.
    const attempts = runs.reduce((sum, n) => sum + n, 0);
    let streak = 0,
      streakMax = 0,
      score = 0;
    for (const n of runs) {
      if (upper && n > 1) streak = 0;
      score += 10 * ++streak;
      streakMax = Math.max(streak, streakMax);
    }
    onFinish({
      gameKey: "gotcha_gears_unity",
      score,
      total: count,
      roundsCompleted: count,
      streakMax,
      accuracy: upper ? (100 * count) / attempts : 100,
      firstTryClear: attempts === count,
      gameSpecific: {
        v: 2,
        correctCount: count,
        requiredRounds: count,
        attempts: Math.min(10000, attempts),
      },
    });
  }
  return (
    <section className="bb-ws ws-gears">
      {round < rounds.length ? (
        <Repair
          key={round}
          layout={rounds[round]}
          upper={upper}
          reduced={reduced}
          index={round}
          success={(n) => {
            setRuns([...runs, n]);
            setRound(round + 1);
          }}
        />
      ) : (
        <Maker band={band} reduced={reduced} finish={finish} />
      )}
    </section>
  );
}

export function GearWorkshop({
  band,
  onComplete,
}: {
  band: WorkshopBand;
  onComplete?: (r: GameResult) => void;
}) {
  const { t } = useTranslation();
  const title = t("games.gotchaGears.title");
  const story = t("workshop.gearStory");
  return (
    <GameShell
      gameKey="gotcha_gears_unity"
      title={title}
      useReportedAccuracy
      scoreDisplay="points"
      briefing={{
        title,
        story,
        compact: true,
        tips: [],
        themeColor: "amber",
        icon: "⚙️",
        controlInstructions: {
          buttons: [t("workshop.placeHelp"), t("workshop.gearFix")],
        },
      }}
      onComplete={onComplete ?? (() => {})}
    >
      {({ onFinish, reducedEffects }) => (
        <Workshop band={band} reduced={reducedEffects} onFinish={onFinish} />
      )}
    </GameShell>
  );
}

function GearLab({ layout, wheel }: { layout: Layout; wheel: Wheel }) {
  const { t } = useTranslation();
  const [middle, setMiddle] = useState(layout.middle);
  const [q, setQ] = useState(0);
  const machine = { ...layout, middle };
  const turns = mesh(train(machine, wheel))[2];
  return (
    <>
      <p>{t("vault.turn")}</p>
      <Machine layout={machine} wheel={wheel} reduced quarters={q} />
      <div className="bb-options">
        {wheels.map((n) => (
          <button
            type="button"
            key={n}
            aria-pressed={middle === n}
            onClick={() => setMiddle(n)}
          >
            {t("workshop.teeth", { n })}
          </button>
        ))}
      </div>
      <div className="bb-options">
        {["0", "¼", "½", "¾", "1"].map((v, i) => (
          <button
            key={v}
            type="button"
            aria-pressed={q === i}
            onClick={() => setQ(i)}
          >
            {v}
          </button>
        ))}
      </div>
      <output>
        {t("vault.quarters", {
          n: q,
          total: Number(((turns * q) / 4).toFixed(3)),
        })}
      </output>
    </>
  );
}
