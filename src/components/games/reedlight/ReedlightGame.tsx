import { Art } from "./SceneArt";
import { Experiment } from "../shared/Experiment";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import i18n from "@/i18n";
import {
  SAMPLES,
  CONDITIONS,
  FINDINGS,
  checkReport,
  finding,
  means,
  minimumPairs,
  type Band,
  type Condition,
  type FieldReport,
} from "@shared/progression/reedlight";
import type { ActivityFinishResult } from "../gameRegistry";
import { fresh, loadDraft, phases, type Draft } from "./draft";
import { marsh, glass, mapArt, sym, avatar, sigil } from "./art";
import en from "./en.json";
import es from "./es.json";
import vi from "./vi.json";
import zh from "./zh-CN.json";
import "./field.css";

for (const [language, copy] of Object.entries({ en, es, vi, "zh-CN": zh }))
  i18n.addResourceBundle(language, "reedlight", copy);
const stops = ["way0", "way1", "way2", "way3"],
  crew = ["ari", "teo", "pip"],
  steps = ["predict", "fit", "measure", "report"];
const predLabel = { mesh: "predPlain", reed: "predReed", close: "predClose" },
  claims = {
    mesh: "claimPlain",
    reed: "claimReed",
    close: "claimClose",
    drink: "claimDrink",
  };
const icons = { mesh: "mesh", reed: "reed", close: "question", drink: "drop" };
const marks = (v: number) => Math.max(0, Math.min(4, 6 - v));
function Button({
  children,
  onClick,
  icon,
  primary = false,
  pressed,
  disabled = false,
}: {
  children: ReactNode;
  onClick: () => void;
  icon?: string;
  primary?: boolean;
  pressed?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={"btn " + (primary ? "primary" : "")}
      onClick={onClick}
      aria-pressed={pressed}
      disabled={disabled}
    >
      {icon && <Art svg={sym(icon)} />}
      <span>{children}</span>
    </button>
  );
}
function Choice({
  label,
  detail,
  selected,
  onClick,
  icon,
}: {
  label: string;
  detail?: string;
  selected: boolean;
  onClick: () => void;
  icon: string;
}) {
  return (
    <button
      type="button"
      className={"pick " + (selected ? "sel" : "")}
      aria-pressed={selected}
      onClick={onClick}
    >
      <span className="em">
        <Art svg={sym(icon)} />
      </span>
      <span>
        {label}
        {detail && <small>{detail}</small>}
      </span>
      <span className="selectmark" aria-hidden="true">
        {selected ? "✓" : ""}
      </span>
    </button>
  );
}
type GameProps = {
  band: Band;
  scope: string;
  completed: Condition[];
  onReport: (report: FieldReport) => ActivityFinishResult;
  preview?: boolean;
};
export default function ReedlightGame({
  band,
  scope,
  completed,
  onReport,
  preview = false,
}: GameProps) {
  const { t, i18n: locale } = useTranslation("reedlight"),
    { t: app } = useTranslation();
  const key = "bb.reedlight.v1:" + scope + ":" + band;
  const [s, setS] = useState<Draft>(() => loadDraft(key, completed)),
    [wins, setWins] = useState(completed);
  const [note, setNote] = useState(""),
    [before, setBefore] = useState(false),
    [inspect, setInspect] = useState(false),
    [pass, setPass] = useState(0);
  const [saving, setSaving] = useState(false),
    pending = useRef(false),
    alive = useRef(true),
    heading = useRef<HTMLHeadingElement>(null);
  const [motion, setMotion] = useState(
      () => !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
    ),
    [sound, setSound] = useState(false),
    audio = useRef<AudioContext | null>(null);
  const upper = band === "g3_5",
    sample = SAMPLES[s.cond],
    rows = sample[band].slice(0, s.n),
    min = minimumPairs(band);
  const reopened = wins.includes("normal"),
    fair = s.flow && s.interval,
    latest = rows[rows.length - 1],
    derived = rows.length ? finding(rows) : null;
  const scenery = useMemo(
    () =>
      marsh(
        s.pos,
        (s.view === "success" ? !!derived && derived !== "close" : reopened) &&
          !before,
        s.cond === "storm",
      ),
    [s.pos, s.view, derived, reopened, before, s.cond],
  );
  const scene = useRef<HTMLDivElement>(null),
    previousPosition = useRef<string | undefined>(undefined);
  useLayoutEffect(() => {
    const group = scene.current?.querySelector<SVGElement>(".walkparty"),
      prior = previousPosition.current;
    const next = group?.style.transform;
    if (
      group &&
      prior &&
      next &&
      prior !== next &&
      motion &&
      !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    )
      group.animate?.([{ transform: prior }, { transform: next }], {
        duration: 550,
        easing: "ease-out",
      });
    previousPosition.current = next;
  }, [scenery, motion, s.view]);
  const location = s.view + ":" + s.phase;
  const lastLocation = useRef(location);
  useLayoutEffect(() => {
    if (lastLocation.current !== location) {
      lastLocation.current = location;
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView?.({ block: "nearest" });
    }
  }, [location]);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(s));
    } catch {
      /* Storage is optional. */
    }
  }, [key, s]);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      void audio.current?.close().catch(() => {});
      audio.current = null;
    };
  }, []);
  function chime() {
    if (!sound) return;
    try {
      const a = audio.current ?? (audio.current = new AudioContext());
      void a.resume().catch(() => {});
      [330, 440].forEach((hz, i) => {
        const osc = a.createOscillator(),
          gain = a.createGain(),
          now = a.currentTime + i * 0.11;
        osc.frequency.value = hz;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.035, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
        osc.connect(gain);
        gain.connect(a.destination);
        osc.start(now);
        osc.stop(now + 0.23);
      });
    } catch {
      /* Sound is optional. */
    }
  }
  function change(v: Partial<Draft>) {
    setNote("");
    setS((old) => ({ ...old, ...v }));
  }
  function go(view: Draft["view"]) {
    setBefore(false);
    setInspect(false);
    setPass(0);
    change({ view });
  }
  function start(cond: Condition) {
    if (cond !== "normal" && !reopened) return;
    setS({
      ...fresh(cond),
      view: "station",
      pos: 3,
      seen: true,
      started: true,
    });
    setNote("");
    setInspect(false);
    setPass(0);
  }
  function collect() {
    if (!fair) {
      setNote(t("wrongCtrl"));
      return;
    }
    if (s.n >= sample[band].length) return;
    const [a, b] = sample[band][s.n];
    change({ phase: "trials", n: s.n + 1, claim: null, control: null });
    setNote(t("logged", { n: s.n + 1, a, b }));
    setPass((p) => p + 1);
    chime();
  }
  async function submit() {
    if (pending.current) return;
    if (!s.claim || !s.prediction) {
      setNote(t("needClaim"));
      return;
    }
    const report: FieldReport = {
      conditionId: s.cond,
      prediction: s.prediction,
      inflowMatched: s.flow,
      intervalMatched: s.interval,
      trials: rows,
      controlAnswer: s.control,
      claimAnswer: s.claim,
    };
    const reason = checkReport(report, band);
    if (reason !== "ok") {
      setNote(t(reason, { n: Math.max(0, min - s.n) }));
      return;
    }
    pending.current = true;
    setSaving(true);
    setNote("");
    try {
      if ((await onReport(report)) === false) throw new Error("unsaved");
      if (!alive.current) return;
      setWins((old) => (old.includes(s.cond) ? old : [...old, s.cond]));
      change({ view: "success", started: false, pos: 3 });
      setBefore(false);
      chime();
    } catch {
      if (alive.current) setNote(app("specialty.reedlight.saveError"));
    } finally {
      pending.current = false;
      if (alive.current) setSaving(false);
    }
  }
  const crewNote = (who: number, copy: string) => (
    <div className="crewline">
      <div className="por">
        <Art svg={'<svg viewBox="-14 -43 29 46">' + avatar(who) + "</svg>"} />
      </div>
      <div>
        <div className="crewname">{t(crew[who])}</div>
        <p className="linecopy">{t(copy)}</p>
      </div>
    </div>
  );
  const hero = (restored: boolean) => (
    <div className="hero" ref={scene}>
      <Art svg={scenery} />
      <span className="sceneSeal">{t("field")}</span>
      <span className="heroname">
        {t(restored ? "restored" : "flooded")} · {t(stops[s.pos])}
      </span>
    </div>
  );
  const notebook = () =>
    rows.length ? (
      <div className="evidence numbers">
        <table>
          <caption>{t("notebook")}</caption>
          <thead>
            <tr>
              {["pair", "plain", "reed"].map((x) => (
                <th scope="col" key={x}>
                  {t(x)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([a, b], i) => (
              <tr key={i}>
                <th scope="row">{i + 1}</th>
                {[a, b].map((v, col) => (
                  <td key={col}>
                    {v}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 78 16"
                      style={{ width: "100%", maxWidth: 100, margin: "auto" }}
                    >
                      {Array.from({ length: 6 }, (_, k) => (
                        <circle
                          key={k}
                          cx={7 + k * 13}
                          cy={8}
                          r={4.5}
                          fill={k < v ? (col ? "#047358" : "#21588b") : "none"}
                          stroke="#618093"
                        />
                      ))}
                    </svg>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {(upper || s.phase === "claim") && (
            <tfoot>
              <tr>
                <th scope="row">{t("avg")}</th>
                {means(rows).map((v, i) => (
                  <td key={i}>
                    {v.toLocaleString(locale.language, {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 2,
                    })}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    ) : (
      <p className="fine">{t("noneYet")}</p>
    );
  const windows = () => (
    <>
      <div
        key={pass}
        className={"winpair " + (pass && motion ? "playing" : "")}
      >
        {((latest ?? [null, null]) as [number | null, number | null]).map(
          (v, i) => (
            <div className="window" key={i}>
              <div className="windowhead">
                <Art svg={sym(i ? "reed" : "mesh")} />
                {t(i ? "reed" : "plain")}
              </div>
              <Art svg={glass(v, i)} />
              <div className="meter">
                {v === null
                  ? t("emptyWin")
                  : (v <= 2 ? "● " : v <= 4 ? "▲ " : "■ ") +
                    t(v <= 2 ? "clear" : v <= 4 ? "mid" : "cloud") +
                    " · " +
                    v +
                    "/6"}
              </div>
              <div className="marks">
                {v === null ? t("zero") : t("marks", { n: marks(v) })}
              </div>
            </div>
          ),
        )}
      </div>
      <p className="fine">{t("lower")}</p>
    </>
  );
  const activePhase = phases.indexOf(s.phase),
    coach = ["pCoach", "kCoach", "moCoach", "claimCoach"][activePhase];
  const title = (k: string) => (
    <h2 ref={heading} tabIndex={-1}>
      {t(k)}
    </h2>
  );
  return (
    <div
      className={"reedlight" + (motion ? "" : " still")}
      lang={locale.language}
      onKeyDown={(e) => {
        if (
          s.view !== "dock" ||
          e.altKey ||
          e.ctrlKey ||
          e.metaKey ||
          (e.target as HTMLElement).closest("details,a")
        )
          return;
        const delta = ["ArrowRight", "d", "D"].includes(e.key)
          ? 1
          : ["ArrowLeft", "a", "A"].includes(e.key)
            ? -1
            : 0;
        if (!delta) return;
        e.preventDefault();
        const pos = Math.max(0, Math.min(3, s.pos + delta));
        change({ pos });
        setNote(t(stops[pos]) + ". " + t("line" + pos));
      }}
    >
      <header className="mast">
        <div className="mast-inner">
          <div className="brand">
            <Art svg={sigil} />
            <div>
              <b>{t("title")}</b>
              <small>{app("specialty.reedlight.second")}</small>
            </div>
          </div>
          <div className="toolbar">
            <span className="badge">{t(upper ? "upper" : "low")}</span>
            <details className="prefs">
              <summary className="topbtn">
                <Art svg={sym("gear")} />
                {t("settings")}
              </summary>
              <div className="settings">
                <Button onClick={() => setMotion(!motion)} pressed={motion}>
                  {t("motion")}: {t(motion ? "full" : "still")}
                </Button>
                <Button onClick={() => setSound(!sound)} pressed={sound}>
                  {t("sound")}: {t(sound ? "on" : "off")}
                </Button>
              </div>
            </details>
          </div>
        </div>
      </header>
      <div className="field-main">
        <div className="trail">
          <span className="eyebrow">
            {t(
              s.view === "map"
                ? "atMap"
                : s.view === "station"
                  ? "dock"
                  : "arc",
            )}
          </span>
          <span className="badge">{t("badgeStudy")}</span>
        </div>
        {s.view === "dock" && (
          <>
            {hero(reopened && !before)}
            <div className="docklayout">
              <div>
                <div className="eyebrow">
                  {t("fieldMission")} / {t("dock")}
                </div>
                <h1 ref={heading} tabIndex={-1}>
                  {t("title")}
                </h1>
                <p className="intro">
                  {t(reopened ? "dockAfter" : "dockIntro")}
                </p>
                <div className="waypoints">
                  {stops.map((name, i) => (
                    <button
                      className={"marker " + (s.pos === i ? "sel" : "")}
                      key={name}
                      aria-pressed={s.pos === i}
                      onClick={() => change({ pos: i })}
                    >
                      <b>{i + 1}</b>
                      {t(name)}
                    </button>
                  ))}
                </div>
                <p className="hint">{t("walkHint")}</p>
              </div>
              <section className="card">
                {crewNote(
                  [0, 1, 2, 0][s.pos],
                  reopened && s.pos === 3 ? "dockReady" : "line" + s.pos,
                )}
                <div className="actions">
                  {s.started ? (
                    <Button primary icon="book" onClick={() => go("station")}>
                      {t("resume")}
                    </Button>
                  ) : !reopened ? (
                    <Button
                      primary
                      icon={s.seen ? "arrow" : "eye"}
                      onClick={() =>
                        s.seen
                          ? start("normal")
                          : change({ pos: 3, seen: true })
                      }
                    >
                      {t(s.seen ? "openStation" : "compareWin")}
                    </Button>
                  ) : (
                    <Button
                      icon="eye"
                      pressed={before}
                      onClick={() => setBefore(!before)}
                    >
                      {t(before ? "after" : "before")}
                    </Button>
                  )}
                  <Button
                    icon="map"
                    primary={reopened}
                    onClick={() => go("map")}
                  >
                    {t("map")}
                  </Button>
                </div>
              </section>
            </div>
          </>
        )}
        {s.view === "station" && (
          <>
            <div className="stationhead">
              <div>
                <div className="eyebrow">{t("stationNum")}</div>
                <h1>{t(s.cond)}</h1>
              </div>
              <Button icon="flag" disabled={saving} onClick={() => go("dock")}>
                {t("startDock")}
              </Button>
            </div>
            <div className="rail">
              {steps.map((x, i) => (
                <span
                  key={x}
                  className={
                    "step " +
                    (i === activePhase
                      ? "current"
                      : i < activePhase
                        ? "past"
                        : "")
                  }
                  aria-current={i === activePhase ? "step" : undefined}
                >
                  {i < activePhase ? "✓" : i + 1} · {t(x)}
                </span>
              ))}
            </div>
            <div className="lab">
              <section className="board">
                <div className="eyebrow">{t(steps[activePhase])}</div>
                {s.phase === "forecast" && (
                  <>
                    {title(upper ? "qPredictU" : "qPredict")}
                    <p className="intro">
                      {t(upper ? "pPredictU" : "pPredict")}
                    </p>
                    <div className="pickgroup">
                      {FINDINGS.map((x) => (
                        <Choice
                          key={x}
                          icon={icons[x]}
                          selected={s.prediction === x}
                          onClick={() => change({ prediction: x })}
                          label={t(predLabel[x])}
                        />
                      ))}
                    </div>
                    <div className="actions">
                      <Button
                        primary
                        disabled={!s.prediction}
                        onClick={() => change({ phase: "kit" })}
                        icon="arrow"
                      >
                        {t("nextKit")}
                      </Button>
                    </div>
                  </>
                )}
                {s.phase === "kit" && (
                  <>
                    {title("kitTitle")}
                    <p className="intro">{t("kitBody")}</p>
                    <div className="pickgroup cols">
                      {(["mesh", "reed"] as const).map((x) => (
                        <Choice
                          key={x}
                          icon={x}
                          selected={s[x]}
                          onClick={() => change({ [x]: true })}
                          label={t(x === "mesh" ? "plain" : "reed")}
                          detail={t(x === "mesh" ? "meshDetail" : "reedDetail")}
                        />
                      ))}
                    </div>
                    <p className="fine">
                      {t("toolCount", { n: Number(s.mesh) + Number(s.reed) })}
                    </p>
                    <div className="actions">
                      <Button
                        primary
                        icon="arrow"
                        disabled={!s.mesh || !s.reed}
                        onClick={() => change({ phase: "trials" })}
                      >
                        {t("startTrials")}
                      </Button>
                    </div>
                  </>
                )}
                {s.phase === "trials" && (
                  <>
                    {title(upper ? "readUpper" : "readTitle")}
                    <p className="intro">
                      {t(upper ? "readBodyU" : "readBody")}
                    </p>
                    {windows()}
                    {upper && (
                      <details className="controlbox">
                        <summary>
                          {t("controls")} · {t(fair ? "same" : "unfair")}
                        </summary>
                        <p className="fine">
                          {t("controlsTip")}: {t("flow")}{" "}
                          {s.flow ? sample.flow : sample.flow === 4 ? 2 : 4} /{" "}
                          {sample.flow} L/s · {t("interval")}{" "}
                          {s.interval ? 60 : 30} / 60 s
                        </p>
                        <div className="actions">
                          <Button
                            onClick={() => change({ flow: !s.flow })}
                            pressed={!s.flow}
                          >
                            {t(s.flow ? "toggleFlow" : "matchFlow")}
                          </Button>
                          <Button
                            onClick={() => change({ interval: !s.interval })}
                            pressed={!s.interval}
                          >
                            {t(s.interval ? "toggleTime" : "matchTime")}
                          </Button>
                        </div>
                      </details>
                    )}
                    <div className="actions">
                      {s.n < sample[band].length && (
                        <Button
                          icon="drop"
                          primary={s.n < min}
                          onClick={collect}
                        >
                          {t(s.n ? "nextPair" : "run")}
                        </Button>
                      )}
                      {s.n >= min && (
                        <Button
                          primary
                          icon="book"
                          onClick={() =>
                            fair
                              ? change({ phase: "claim" })
                              : setNote(t("wrongCtrl"))
                          }
                        >
                          {t("write")}
                        </Button>
                      )}
                      {latest && (
                        <Button
                          icon="replay"
                          onClick={() => {
                            setPass((p) => p + 1);
                            setNote(
                              t("stillReplay", {
                                a: marks(latest[0]),
                                b: marks(latest[1]),
                              }),
                            );
                          }}
                        >
                          {t("replayWin")}
                        </Button>
                      )}
                    </div>
                    <div className="actions">
                      <Button
                        icon="drop"
                        pressed={inspect}
                        onClick={() => setInspect(!inspect)}
                      >
                        {t("inlet")}
                      </Button>
                    </div>
                    {inspect && (
                      <div className="controlbox">
                        <Art svg={glass(sample.inlet, 3)} />
                        {t("inletLabel", { n: sample.inlet })}
                      </div>
                    )}
                  </>
                )}
                {s.phase === "claim" && (
                  <>
                    {title(upper ? "claimTitle" : "claimTitleK")}
                    <p className="intro">{t("claimIntro")}</p>
                    <p>{t("lower")}</p>
                    {notebook()}
                    <p className="fine">{t("uncRule")}</p>
                    <BedLab upper={upper} />

                    {upper && (
                      <>
                        <h3>{t("ctrlQ")}</h3>
                        <div className="pickgroup">
                          {(["fixed", "module", "value"] as const).map(
                            (x, i) => (
                              <Choice
                                key={x}
                                icon={["wave", "gear", "book"][i]}
                                label={t(
                                  ["fixedOpt", "moduleOpt", "resultOpt"][i],
                                )}
                                selected={s.control === x}
                                onClick={() => {
                                  if (!saving) change({ control: x });
                                }}
                              />
                            ),
                          )}
                        </div>
                      </>
                    )}
                    <h3>{t("claimQ")}</h3>
                    <div className="pickgroup">
                      {([...FINDINGS, "drink"] as const).map((x) => (
                        <Choice
                          key={x}
                          icon={icons[x]}
                          label={t(claims[x])}
                          selected={s.claim === x}
                          onClick={() => {
                            if (!saving) change({ claim: x });
                          }}
                        />
                      ))}
                    </div>
                    <div className="actions">
                      <Button
                        primary
                        icon="book"
                        onClick={() => void submit()}
                        disabled={saving}
                      >
                        {saving
                          ? app("specialty.reedlight.saving")
                          : t("reportBtn")}
                      </Button>
                      <Button
                        disabled={saving}
                        onClick={() =>
                          s.n < 5 ? collect() : change({ phase: "trials" })
                        }
                      >
                        {t(s.n < 5 ? "procClaimMore" : "backTrials")}
                      </Button>
                    </div>
                  </>
                )}
              </section>
              <aside className="side">
                <div className="card crewcard">
                  {crewNote([0, 1, 2, 2][activePhase], coach)}
                </div>
                <div className="card">
                  <div className="eyebrow">{t("forecastLabel")}</div>
                  <p>{t(s.prediction ? predLabel[s.prediction] : "memory")}</p>
                  {s.phase === "trials" && notebook()}
                </div>
              </aside>
            </div>
          </>
        )}
        {s.view === "success" && (
          <>
            {hero(derived !== "close" && !before)}
            <div className="docklayout">
              <div>
                <div className="eyebrow">
                  {t("dock")} / {t(s.cond)}
                </div>
                <h1 ref={heading} tabIndex={-1}>
                  {t(derived === "close" ? "uncWin" : "win")}
                </h1>
                <p className="intro">
                  {t(
                    derived === "close"
                      ? "winClose"
                      : derived === "reed"
                        ? "winReed"
                        : "winPlain",
                  )}{" "}
                  {t(s.prediction === derived ? "heldGuess" : "revised")}
                </p>
                <div className="actions">
                  <Button primary icon="map" onClick={() => go("map")}>
                    {t("map")}
                  </Button>
                  <Button icon="flag" onClick={() => go("dock")}>
                    {t("returnDock")}
                  </Button>
                  {derived !== "close" && (
                    <Button
                      icon="eye"
                      pressed={before}
                      onClick={() => setBefore(!before)}
                    >
                      {t(before ? "after" : "before")}
                    </Button>
                  )}
                </div>
              </div>
              <div className="card">
                {crewNote(
                  2,
                  derived === "close" ? "stillNotClear" : "welcomeBird",
                )}
                {notebook()}
              </div>
            </div>
          </>
        )}
        {s.view === "map" && (
          <>
            <h1 ref={heading} tabIndex={-1}>
              {t("map")}
            </h1>
            <p className="intro">{t("mapIntro")}</p>
            <Art svg={mapArt()} />
            <div className="mapgrid">
              <section className="card">
                <div className="eyebrow">
                  {t("stationNum")} · {t("open")}
                </div>
                <h3>{t("dock")}</h3>
                <p>{t("conditionPick")}</p>
                <div className="conditions">
                  {CONDITIONS.map((c) => (
                    <Button
                      key={c}
                      primary={c === "normal"}
                      disabled={c !== "normal" && !reopened}
                      onClick={() => start(c)}
                    >
                      {t(c)}
                      {wins.includes(c) ? " ✓" : ""}
                    </Button>
                  ))}
                </div>
                {!reopened && <p className="hint">{t("unlockHint")}</p>}
              </section>
              {["rainboard", "mirror"].map((x, i) => (
                <section className="card blocked" key={x}>
                  <span className="notebadge">{t("mapLocked")}</span>
                  <h3>{t(x)}</h3>
                  <p>{t(i ? "mirrorDesc" : "rainDesc")}</p>
                </section>
              ))}
            </div>
            <div className="actions">
              <Button icon="flag" onClick={() => go("dock")}>
                {t("returnDock")}
              </Button>
            </div>
          </>
        )}
        <p
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className={note ? "notice" : "sr"}
        >
          {note}
        </p>
      </div>
      <footer className="field-footer">
        <span>{t("smallRule")}</span>
        {preview ? (
          <b>{app("specialty.reedlight.preview")}</b>
        ) : (
          <Link to="/student/specialty">{app("specialty.reedlight.back")}</Link>
        )}
      </footer>
    </div>
  );
}

// Fixed classroom snapshot, read from the provisional USGS table, parameter 63680.
// https://waterdata.usgs.gov/nwis/uv?legacy=1&site_no=05538010
export function BedLab({ upper }: { upper: boolean }) {
  const { t, i18n } = useTranslation("reedlight");
  const [step, setStep] = useState(0);
  return (
    <Experiment title={t("bedTitle")}>
      <svg viewBox="0 0 300 106" aria-hidden="true">
        <rect width="300" height="106" rx="12" fill="#d8f1ff" />
        <path d="M0 39 H300 V99 H0Z" fill="#84cee4" />
        <rect y={88} width={300} height={18} rx={6} fill="#a28b72" />
        {[104, 137, 177, 213].map((x, i) => (
          <g key={x} transform={"translate(" + x + " 0)"}>
            <path
              d="M0 88Q-8 44 1 19 M0 66Q13 56 14 29 M-3 52Q-19 35 -14 21"
              fill="none"
              stroke="#107357"
              strokeWidth={4}
            />
            <rect
              x={-3}
              y={i % 2 ? 5 : 11}
              width={9}
              height={18}
              rx={4}
              fill="#875334"
            />
            <path
              d="M0 81l-9 18m9-18 11 19M0 81V98"
              stroke="#73401c"
              fill="none"
              strokeWidth={2}
            />
          </g>
        ))}
        {Array.from({ length: 19 }, (_, i) => (
          <ellipse
            key={i}
            cx={8 + 16 * i}
            cy={94 + (i % 3) * 3}
            rx="7"
            ry="4"
            fill={i % 2 ? "#bdac92" : "#735d49"}
          />
        ))}
        {Array.from({ length: 12 }, (_, i) => (
          <circle
            key={i}
            r={3.3}
            fill="#743c1e"
            cx={
              10 +
              i * 5 +
              [0, 96, 134][step] +
              (i % 4 === 0 && step === 2 ? 76 : 0)
            }
            cy={step === 2 && i % 4 !== 0 ? 85 : 46 + ((i * 7) % 30)}
          />
        ))}
      </svg>
      <div className="bb-options">
        {[0, 1, 2].map((i) => (
          <button
            key={i}
            type="button"
            aria-pressed={i === step}
            onClick={() => setStep(i)}
          >
            {t("stage" + i)}
          </button>
        ))}
      </div>
      <p aria-live="polite">{t("flow" + step)}</p>
      <small>{t("smallRule")}</small>
      {upper && (
        <aside>
          <strong>{t("fieldData")}</strong>
          <p>{t("rockdale", { value: (4.9).toLocaleString(i18n.language) })}</p>
        </aside>
      )}
    </Experiment>
  );
}
