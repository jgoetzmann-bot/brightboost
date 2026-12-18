import { Experiment, Meter } from "./shared/Experiment";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import GameShell, { type GameResult } from "./shared/GameShell";
import { PracticeTools } from "./shared/PracticeTools";
import { BAND_CONFIG, getGradeBand, type GradeBand } from "./gradeBandContent";
import {
  angles,
  goals,
  settings,
  events,
  reading,
  thoughts,
  transfer,
  scoreDistance,
  errorFromFlag,
  type Card,
  type Setting,
  type Thought,
} from "@shared/progression/workshop";
import { WorkshopSave } from "./workshop/WorkshopSave";
import { Field } from "./workshop/Field";
import "./workshop/workshop.css";

interface Scores {
  dash: number;
  jump: number;
  toss: number;
}
type EventKey = keyof Scores;

const IDEAL_TOSS = 50;
const ICONS: Record<string, string> = { dash: "🏃", jump: "🦘", toss: "🥎" };
/** Highest score a single event can reach — the ceiling a retry can only hold. */
const MAX_EVENT_SCORE = 10;

export function zoneScore(pos: number, s: number, e: number): number {
  const c = (s + e) / 2,
    hw = (e - s) / 2,
    d = Math.abs(pos - c);
  return d <= hw ? 10 : Math.max(0, Math.round(10 - (d - hw) * 20));
}
export function tossScore(v: number) {
  return Math.max(0, Math.round(10 - Math.abs(v - IDEAL_TOSS) * 0.2));
}

export function dashMeasurement(pos: number) {
  return 3 + pos * 3;
}

export function jumpMeasurement(level: number) {
  return 0.8 + level * 1.2;
}

export function tossMeasurement(value: number) {
  return value * 0.2;
}

// The first three events keep their points. Score the retry on its own
// performance so a stronger first attempt can never lower the final score.
export function retryResult(before: number, after: number) {
  const points = Math.floor(Math.max(0, Math.min(MAX_EVENT_SCORE, after)) / 2);
  const outcome =
    after > before
      ? "improved"
      : after < before
        ? "lower"
        : after === MAX_EVENT_SCORE
          ? "held_ceiling"
          : "held";
  return { points, outcome };
}

export function buildMoveMeasureCompletionPayload(params: {
  scores: Scores;
  impEvent: EventKey | null;
  impScore: number;
  exitAns: string | null;
}): GameResult {
  const { scores, impEvent, impScore, exitAns } = params;
  const base = scores.dash + scores.jump + scores.toss;
  const bonus = impEvent ? retryResult(scores[impEvent], impScore).points : 0;
  const eBonus = exitAns === "correct" ? 5 : 0;
  const total = base + bonus + eBonus;
  return {
    gameKey: "move_measure",
    score: total,
    total: 40,
    streakMax: 0,
    roundsCompleted: 3,
    accuracy: Math.round((total / 40) * 100),
    gameSpecific: {
      dash: scores.dash,
      jump: scores.jump,
      toss: scores.toss,
      impEvent,
      impScore,
      exitCorrect: exitAns === "correct",
    },
  };
}

type Phase =
  | "first"
  | "choose"
  | "experiment"
  | "coach"
  | "transfer"
  | "review";
const settingIcons = {
  dash: ["↤", "◆", "↦"],
  jump: ["●", "●●", "●●●"],
  toss: ["⤴", "↗", "↑"],
};
const metres = (n: number) => n.toFixed(1) + " m";
const limits = { dash: [2.5, 6.5], jump: [0.6, 2.2], toss: [0, 23.1] };

function Meet({
  band,
  onFinish,
  reduced,
}: {
  band: GradeBand;
  onFinish: (r: GameResult) => void;
  reduced: boolean;
}) {
  const { t } = useTranslation();
  const tr = (k: string, values = {}) => t(`workshop.${k}`, values);
  const upper = BAND_CONFIG[band].enablePredict;
  const [phase, setPhase] = useState<Phase>("first");
  const [focus, setFocus] = useState<EventKey>("dash");
  const [powers, setPowers] = useState<Scores>({
    dash: 25,
    jump: 75,
    toss: 35,
  });
  const [change, setChange] = useState<Setting>(1);
  const [savedCard, setSavedCard] = useState<Card | null>(null);
  const [best, setBest] = useState(0);
  const [thought, setThought] = useState<Thought | null>(null);
  const [result, setResult] = useState(false);
  const [prediction, setPrediction] = useState<number | null>(null);
  const [angle, setAngle] = useState<Setting | null>(null);
  const [restored, setRestored] = useState(false);
  const first = phase === "first";
  const trial = phase === "transfer";
  const field = trial ? "toss" : focus;
  const target = trial ? transfer.target : goals[field];
  const power = trial ? transfer.power : powers[focus];
  const setting = trial ? (angle ?? 1) : change;
  const before = (e: EventKey) => reading(e, powers[e], 1);
  const original = (e: EventKey) => scoreDistance(e, before(e));
  const value = reading(field, power, setting);
  const after = reading(focus, powers[focus], change);
  const score = scoreDistance(field, value);
  const error = errorFromFlag(value, target);
  const hit = Math.abs(error) <= 0.5;
  const miss =
    error === 0
      ? tr("onFlag")
      : tr(error > 0 ? "past" : "short", { amount: metres(Math.abs(error)) });
  const goal = tr("flag", { value: metres(target) });
  const label = (e: EventKey, i: Setting) =>
    e === "toss" ? angles[i] + "°" : tr(e + i);
  const card: Card = {
    v: 1,
    band,
    event: focus,
    power: powers[focus],
    setting: change,
    thought: thought ?? "same",
  };
  const [min, max] = first
    ? field === "dash"
      ? [3, 6]
      : field === "jump"
        ? [0.8, 2]
        : [0, 20]
    : limits[field];
  const guess = prediction ?? min;
  const isCard = phase === "coach" || phase === "review";
  const title =
    phase === "choose"
      ? tr("choose")
      : isCard
        ? tr("coach")
        : trial
          ? tr("newFlag")
          : first
            ? tr(field)
            : tr("change");
  const words = thoughts.map((k) => tr("idea_" + k));
  function reset() {
    setResult(false);
    setPrediction(null);
    setRestored(false);
  }
  function advance() {
    reset();
    if (first) {
      if (focus === "toss") setPhase("choose");
      else setFocus(focus === "dash" ? "jump" : "toss");
    } else if (trial) setPhase("review");
    else setPhase("coach");
  }
  function run() {
    setResult(true);
    if (phase === "experiment") setBest((n) => Math.max(n, score));
  }
  function finish() {
    onFinish(
      buildMoveMeasureCompletionPayload({
        scores: {
          dash: original("dash"),
          jump: original("jump"),
          toss: original("toss"),
        },
        impEvent: focus,
        impScore: best,
        exitAns:
          Math.abs(
            errorFromFlag(
              reading("toss", transfer.power, angle ?? 1),
              transfer.target,
            ),
          ) <= 0.5
            ? "correct"
            : "try",
      }),
    );
  }
  const compare = (
    <div className="ws-row ws-compare">
      {[1, change].map((s, i) => (
        <div key={i}>
          <small>
            {tr(i ? "after" : "before")} · {label(focus, s as Setting)}
          </small>
          <strong>{metres(i ? after : before(focus))}</strong>
          <span>{i ? scoreDistance(focus, after) : original(focus)} / 10</span>
        </div>
      ))}
    </div>
  );
  return (
    <section className="bb-ws ws-track">
      <header>
        <div>
          <small>
            {first
              ? events.indexOf(field) + 1 + " / 3"
              : ICONS[field] + " " + tr(field)}
          </small>
          <h2>{title}</h2>
        </div>
        <PracticeTools
          text={
            isCard
              ? [title, tr("pickIdea"), ...words].join(". ")
              : phase === "choose"
                ? title
                : [
                    title,
                    goal,
                    trial ? tr("near") : tr("closer"),
                    result ? metres(value) + " " + miss : "",
                    upper && !result ? tr("predict") : "",
                  ].join(". ")
          }
        />
      </header>
      {phase === "choose" ? (
        <div className="ws-column">
          {events.map((e) => (
            <button
              key={e}
              onClick={() => {
                setFocus(e);
                setPhase("experiment");
              }}
            >
              {ICONS[e]} {tr(e)} · {metres(before(e))} · {original(e)}/10{" "}
              <span>→ {tr(e + "Var")}</span>
            </button>
          ))}
        </div>
      ) : isCard ? (
        <>
          <div className="ws-panel">
            <h3>
              {tr(focus)} · {tr(focus + "Var")}
            </h3>
            {compare}
            <p>{tr("pickIdea")}</p>
            <div className="ws-column">
              {thoughts.map((v, i) => (
                <button
                  key={v}
                  aria-pressed={thought === v}
                  onClick={() => setThought(v)}
                >
                  <span aria-hidden="true">{["←", "=", "→"][i]} </span>
                  {words[i]}
                </button>
              ))}
            </div>
            {thought && (
              <p role="status">
                {tr(
                  thought ===
                    (after === before(focus)
                      ? "same"
                      : after > before(focus)
                        ? "farther"
                        : "shorter")
                    ? "matches"
                    : "lookAgain",
                )}
              </p>
            )}
          </div>
          <WorkshopSave
            value={card}
            canSave={!!thought}
            restore={(saved) => setSavedCard(saved)}
          />
          {savedCard && (
            <div className="ws-panel">
              <h3>
                {tr(savedCard.event)} ·{" "}
                {label(savedCard.event, savedCard.setting)}
              </h3>
              <p>
                {metres(reading(savedCard.event, savedCard.power, 1))} →{" "}
                {metres(
                  reading(savedCard.event, savedCard.power, savedCard.setting),
                )}
              </p>
              <p>{tr("idea_" + savedCard.thought)}</p>
              <button onClick={() => setSavedCard(null)}>{tr("coach")}</button>
            </div>
          )}
          <div className="ws-row">
            {phase === "coach" && (
              <button
                onClick={() => {
                  reset();
                  setPhase("experiment");
                }}
              >
                {tr("tryAgain")}
              </button>
            )}
            <button
              className="ws-go"
              disabled={!thought}
              onClick={
                phase === "review"
                  ? finish
                  : () => {
                      reset();
                      setPhase("transfer");
                    }
              }
            >
              {tr(phase === "review" ? "finish" : "newFlag")} →
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="ws-banner">
            <b>⚑ {goal}</b>
            <span>{tr(trial ? "near" : "closer")}</span>
          </div>
          <Field
            key={field + Number(result)}
            flag={target}
            event={field}
            value={result ? value : null}
            setting={setting}
            reduced={reduced}
          />
          {!result ? (
            <>
              {first ? (
                <label className="ws-range">
                  <span>{tr("power")}</span>
                  <output>{power}%</output>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={power}
                    aria-label={tr("power")}
                    aria-valuetext={power + "%"}
                    onChange={(e) =>
                      setPowers({ ...powers, [field]: Number(e.target.value) })
                    }
                  />
                </label>
              ) : (
                <fieldset>
                  <legend>
                    {tr(field + "Var")} · 🔒 {tr("power")} {power}%
                  </legend>
                  <div className="ws-row">
                    {settings.map((i) => (
                      <button
                        key={i}
                        disabled={!trial && i === 1}
                        aria-pressed={trial ? angle === i : change === i}
                        onClick={() => {
                          if (trial) setAngle(i);
                          else setChange(i);
                          setThought(null);
                        }}
                      >
                        <span aria-hidden="true">{settingIcons[field][i]}</span>{" "}
                        {label(field, i)}
                      </button>
                    ))}
                  </div>
                  {field === "toss" && power === 0 && <p>{tr("zero")}</p>}
                </fieldset>
              )}
              {upper && (
                <label className="ws-range">
                  <span>{tr("predict")}</span>
                  <output>{metres(guess)}</output>
                  <input
                    type="range"
                    aria-label={tr("predict")}
                    min={min}
                    max={max}
                    step=".1"
                    value={guess}
                    aria-valuetext={metres(guess)}
                    onChange={(e) => setPrediction(Number(e.target.value))}
                  />
                  <button
                    aria-pressed={prediction !== null}
                    onClick={() => setPrediction(guess)}
                  >
                    {tr("lock")} {metres(guess)}
                  </button>
                </label>
              )}
              <button
                className="ws-go"
                disabled={
                  (upper && prediction === null) ||
                  (trial && angle === null) ||
                  (phase === "experiment" && change === 1)
                }
                onClick={run}
              >
                {ICONS[field]} {tr("run")}
              </button>
            </>
          ) : (
            <>
              <div className="ws-panel" role="status">
                <h3>
                  {metres(value)} · {miss}{" "}
                  {trial ? (hit ? "✓" : "↻") : "· " + score + "/10"}
                </h3>
                {upper && !restored && (
                  <p>{tr("forecast", { value: metres(guess) })}</p>
                )}
                {phase === "experiment" && (
                  <>
                    {compare}
                    <p>{tr("kept", { n: best })}</p>
                  </>
                )}
                {field === "toss" && (
                  <Experiment title={t("vault.arcs")}>
                    <TossLab power={power} />
                  </Experiment>
                )}
                {trial && <p>{tr(hit ? "transferYes" : "transferNo")}</p>}
              </div>
              <div className="ws-row">
                {!first && <button onClick={reset}>{tr("tryAgain")}</button>}
                {phase === "experiment" && (
                  <button
                    onClick={() => {
                      setChange(1);
                      setThought(null);
                      setRestored(true);
                    }}
                  >
                    {tr("restore")}
                  </button>
                )}
                <button className="ws-go" disabled={restored} onClick={advance}>
                  {tr("next")} →
                </button>
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}

export default function MoveMeasureGame({
  config,
  onComplete,
}: {
  config?: unknown;
  onComplete?: (result: GameResult) => void;
}) {
  const { t } = useTranslation();
  const title = t("workshop.meet");
  const story = t("workshop.fieldStory");
  return (
    <GameShell
      gameKey="move_measure"
      title={title}
      briefing={{
        title,
        story,
        icon: "🏃",
        themeColor: "emerald",
        compact: true,
        tips: [],
        controlInstructions: { buttons: [story] },
      }}
      onComplete={onComplete ?? (() => {})}
    >
      {({ onFinish, reducedEffects }) => (
        <Meet
          band={getGradeBand(config)}
          reduced={reducedEffects}
          onFinish={onFinish}
        />
      )}
    </GameShell>
  );
}

function TossLab({ power }: { power: number }) {
  const { t } = useTranslation();
  const [pick, setPick] = useState<Setting>();
  const [shown, setShown] = useState(false);
  const values = settings.map((s) => reading("toss", power, s));
  return (
    <>
      <p>{t("vault.arcRules", { power })}</p>
      <div className="bb-options">
        {settings.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={pick === k}
            onClick={() => setPick(k)}
          >
            {angles[k]}°
          </button>
        ))}
      </div>
      {!shown ? (
        <button
          type="button"
          disabled={pick === undefined}
          onClick={() => setShown(true)}
        >
          {t("vault.mark")}
        </button>
      ) : (
        <div>
          {settings.map((k) => (
            <Meter
              key={k}
              label={(pick === k ? "★ " : "") + angles[k] + "°"}
              value={values[k]}
              total={24}
              suffix={metres(values[k])}
            />
          ))}
        </div>
      )}
    </>
  );
}
