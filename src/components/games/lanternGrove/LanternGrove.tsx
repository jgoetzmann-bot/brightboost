import { useEffect, useState, useRef, useLayoutEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Compass,
  Footprints,
  Settings,
  Volume2,
  VolumeX,
  Undo2,
  Sparkles,
  RefreshCw,
  Printer,
} from "lucide-react";
import i18n from "@/i18n";
import InstructionReadAloud from "@/components/activities/InstructionReadAloud";
import { useReducedGameEffects } from "../shared/useReducedGameEffects";
import type { GameResult } from "../shared/GameShell";
import {
  animals,
  available,
  classify,
  examples,
  finishResult,
  fresh,
  isExample,
  practicePair,
  pairCounts,
  keep,
  lamps,
  parse,
  route,
  storageKey,
  type Draft,
  type Clue,
  type Lamp,
  type Shape,
} from "./model";
import { Field, Pixel, Trail } from "./Scene";
import en from "./en.json";
import es from "./es.json";
import "./grove.css";

i18n.addResourceBundle("en", "lantern", en);
i18n.addResourceBundle("es", "lantern", es);

type Screen =
  | "map"
  | "choose"
  | "guess"
  | "result"
  | "keep"
  | "guide"
  | "lab"
  | "settings"
  | "reset";
type Props = {
  scope: string;
  upper?: boolean;
  /** Anonymous games keep cards in memory and leave classroom drafts untouched. */
  practice?: boolean;
  onReplay?: () => void;
  onComplete?: (r: GameResult) => void | boolean | Promise<void | boolean>;
};
export default function LanternGrove(props: Props) {
  return <Grove key={storageKey(props.scope, !!props.upper)} {...props} />;
}
function load(key: string) {
  try {
    const raw = localStorage.getItem(key);
    const saved = parse(raw);
    return { draft: saved ?? fresh(), failed: !!raw && !saved };
  } catch {
    return { draft: fresh(), failed: true };
  }
}
function Grove({
  scope,
  upper = false,
  practice,
  onComplete,
  onReplay,
}: Props) {
  const { t, i18n: locale } = useTranslation("lantern");
  const key = storageKey(scope, upper);
  const [start] = useState(() =>
    practice ? { draft: fresh(), failed: false } : load(key),
  );
  const Title = practice ? "h2" : "h1";
  const [draft, setDraft] = useState(start.draft);
  const [noStorage, setNoStorage] = useState(start.failed);
  const [place, setPlace] = useState<Screen>(
    draft.found.length === 10 ? "guide" : "map",
  );
  const [id, setId] = useState(0);
  const [clue, setClue] = useState<Clue>("crown");
  const [answer, setAnswer] = useState<Lamp | null>(null);
  const [before, setBefore] = useState<Lamp | null>(null);
  const [wrong, setWrong] = useState(false);
  const [overlay, setOverlay] = useState<Screen | null>(null);
  const screen = overlay ?? place;
  const [mix, setMix] = useState<Shape>({ crown: "leaf", coat: "stripes" });
  const [tested, setTested] = useState(false);
  const [body, setBody] = useState(0);
  const [labClue, setLabClue] = useState<Clue>("crown");
  const [saveState, setSaveState] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const sending = useRef(false);
  const [sound, setSound] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const { reducedEffects: less, setReducedEffects: setLess } =
    useReducedGameEffects();
  const region = useRef<HTMLDivElement>(null);
  const last = useRef(screen);
  const animal = animals[id];
  const training = isExample(id);
  const n = draft.found.length,
    complete = n === 10,
    zone = route(draft);
  const cards = examples(draft);
  const { lamp, matches } = classify(cards, animal, clue);
  const success = lamp === animal.lamp;
  const remix = classify(cards, mix, labClue);
  const target = available(draft)[0];
  const language = locale.language.startsWith("es") ? "es" : "en";
  const tip = t(
    complete
      ? "done"
      : n === 0
        ? "intro"
        : n === 1
          ? "find"
          : n === 2
            ? "trial"
            : n === 3
              ? "trick"
              : n < 6
                ? "pair"
                : n === 9
                  ? "last"
                  : !draft.asked
                    ? "night"
                    : !draft.found.includes(8)
                      ? "missing"
                      : target === 6
                        ? "ready"
                        : "more",
    { name: animals[target]?.name },
  );
  const prompt =
    screen === "map"
      ? tip
      : screen === "choose"
        ? t("choose")
        : screen === "guess"
          ? t(
              training
                ? wrong
                  ? "wrong"
                  : "learn"
                : id === 3 && clue === "coat"
                  ? "coatTry"
                  : id === 6 && !draft.asked
                    ? "testStar"
                    : "predict",
              { name: animal.name },
            )
          : screen === "keep"
            ? t("yes")
            : screen === "result"
              ? t(
                  !lamp
                    ? id === 9
                      ? "plainAsk"
                      : "unknown"
                    : !success
                      ? "different"
                      : id === 6
                        ? "helped"
                        : "agree",
                  { name: animal.name, other: animals[matches[0]]?.name },
                )
              : screen === "lab"
                ? tested
                  ? remix.lamp
                    ? t("guessed", { name: t(remix.lamp) })
                    : t("noVote")
                  : t("mix")
                : screen === "guide"
                  ? complete
                    ? t("share")
                    : t(n ? "chooseBuddy" : "none")
                  : t("introTip");
  const busy = saveState === "saving";
  useLayoutEffect(() => {
    if (last.current === screen) return;
    last.current = screen;
    const node = region.current;
    if (!node) return;
    node.focus({ preventScroll: true });
    if (node.getBoundingClientRect().top < 0)
      node.scrollIntoView({ block: "start" });
  }, [screen]);
  useEffect(
    () => () => {
      void audio.current?.close().catch(() => {});
    },
    [],
  );
  function note(kind: "tap" | "yes" | "ask", force = false) {
    if ((!force && !sound) || !window.AudioContext) return;
    try {
      const ctx = audio.current ?? (audio.current = new AudioContext());
      void ctx.resume().catch(() => {});
      (kind === "tap"
        ? [494]
        : kind === "yes"
          ? [523, 659, 784, 1046]
          : [440, 523]
      ).forEach((f, k) => {
        const osc = ctx.createOscillator(),
          gain = ctx.createGain(),
          at = ctx.currentTime + k * 0.085;
        osc.type = "triangle";
        osc.frequency.value = f;
        gain.gain.setValueAtTime(0.063, at);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(at);
        osc.stop(at + 0.24);
      });
    } catch {
      /* All game feedback is also visible. */
    }
  }
  function write(next: Draft) {
    setDraft(next);
    if (practice) return;
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setNoStorage(false);
    } catch {
      setNoStorage(true);
    }
  }
  function revise(change: Partial<Draft> = {}) {
    write({
      ...draft,
      ...change,
      revisions: Math.min(10000, draft.revisions + 1),
    });
  }
  function encounter(i: number) {
    if (!available(draft).includes(i)) return;
    note("tap");
    setId(i);
    setWrong(false);
    setBefore(null);
    setAnswer(null);
    setClue(i === 3 ? "coat" : "crown");
    setPlace(i === 4 || i === 5 || i === 9 ? "choose" : "guess");
  }
  function guess(value: Lamp) {
    setAnswer(value);
    if (training) {
      if (value !== animal.lamp) {
        setWrong(true);
        note("ask");
        return;
      }
      setWrong(false);
      setPlace("keep");
      note("yes");
      return;
    }
    setPlace("result");
    note(success ? "yes" : "ask");
  }
  function collect() {
    const next = keep(draft, id);
    write(next);
    setPlace(next.found.length === 10 ? "guide" : "map");
    note("yes");
  }
  function again() {
    if (!lamp && id !== 9) {
      revise({ asked: true });
      setPlace("map");
      return;
    }
    setBefore(lamp);
    revise();
    setPlace("choose");
  }
  function back() {
    if (busy) return;
    if (overlay === "reset") {
      setOverlay("settings");
      return;
    }
    if (overlay) {
      setOverlay(null);
      return;
    }
    if (place === "lab") {
      setPlace("guide");
      return;
    }
    if (!complete) setPlace("map");
  }
  async function finish() {
    if (!draft.reflection || sending.current || !complete) return;
    sending.current = true;
    setSaveState("saving");
    try {
      if (onComplete && (await onComplete(finishResult(draft))) === false)
        throw new Error();
      setSaveState("saved");
      note("yes");
    } catch {
      sending.current = false;
      setSaveState("error");
    }
  }
  const cardLine = (list: number[], show: boolean) => (
    <div className="lg-cards">
      {list.map((i) => (
        <span key={i} className={show && matches.includes(i) ? "lg-match" : ""}>
          <Pixel id={i} />
          <span>
            {animals[i].name}
            <small>{t(animals[i][screen === "lab" ? labClue : clue])}</small>
          </span>
          <Pixel id={animals[i].lamp} />
          <span className="lg-sr">{t(animals[i].lamp)}</span>
        </span>
      ))}
    </div>
  );
  const chip = (name: Clue, s: Shape) => (
    <span className="lg-chip">
      <Pixel id={s[name]} />
      {t(s[name])}
    </span>
  );
  const clueButtons = (change: (c: Clue) => void, active?: Clue) => (
    <div className="lg-buttons">
      {(["crown", "coat"] as const).map((c) => (
        <button
          type="button"
          className="lg-btn"
          aria-pressed={active === undefined ? undefined : c === active}
          key={c}
          onClick={() => change(c)}
        >
          <Pixel id={screen === "lab" ? mix[c] : animal[c]} />
          {t(c)}
        </button>
      ))}
    </div>
  );
  const listen = (
    <InstructionReadAloud
      language={language}
      text={prompt}
      buttonClassName="lg-btn lg-read"
    />
  );
  return (
    <section
      className="lg-game"
      data-less={less}
      lang={language}
      aria-label={t("title")}
      onKeyDown={(e) => {
        if (e.key === "Escape") back();
      }}
    >
      <header className="lg-header">
        <div className="lg-brand">
          <Pixel id="lantern" />
          <div>
            {!practice && <small>{t("lane")}</small>}
            <Title>{t("title")}</Title>
          </div>
        </div>
        <div className="lg-actions">
          <button
            type="button"
            className="lg-tool lg-book"
            aria-label={t("guide") + " " + n + "/10"}
            disabled={busy}
            onClick={() => {
              if (screen === "guide") back();
              else if (complete) {
                setOverlay(null);
                setPlace("guide");
              } else setOverlay("guide");
            }}
          >
            <BookOpen />
            <span>{t("guide")}</span>
            <b>{n}/10</b>
          </button>
          <button
            type="button"
            className="lg-tool"
            aria-label={t("music")}
            aria-pressed={sound}
            onClick={() => {
              if (!sound) note("yes", true);
              setSound(!sound);
            }}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          <button
            type="button"
            className="lg-tool"
            disabled={busy}
            aria-label={t("settings")}
            onClick={() =>
              setOverlay(screen === "settings" ? null : "settings")
            }
          >
            <Settings />
          </button>
        </div>
      </header>
      <div className="lg-shell" tabIndex={-1} ref={region}>
        {screen === "map" ? (
          <Trail draft={draft} meet={encounter} less={less} tip={tip} />
        ) : screen === "settings" || screen === "reset" ? (
          <div className="lg-page">
            <h2>{t(screen === "settings" ? "settings" : "startOver")}</h2>
            {screen === "reset" ? (
              <div className="lg-buttons">
                <button
                  type="button"
                  className="lg-btn"
                  onClick={() => setOverlay("settings")}
                >
                  {t("cancel")}
                </button>
                <button
                  type="button"
                  className="lg-btn primary"
                  onClick={() => {
                    write(fresh());
                    onReplay?.();
                    setPlace("map");
                    setOverlay(null);
                    setSaveState("idle");
                    sending.current = false;
                    setTested(false);
                    setBody(0);
                    setMix({ crown: "leaf", coat: "stripes" });
                    setLabClue("crown");
                  }}
                >
                  {t("clean")}
                </button>
              </div>
            ) : (
              <>
                {!practice && (
                  <>
                    <small>{t("chooseLang")}</small>
                    <div className="lg-buttons">
                      {["en", "es"].map((l) => (
                        <button
                          type="button"
                          key={l}
                          className="lg-btn"
                          aria-pressed={language === l}
                          onClick={() => void locale.changeLanguage(l)}
                        >
                          {l === "es" ? "Español" : "English"}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                <div className="lg-buttons">
                  <button
                    type="button"
                    className="lg-btn"
                    aria-pressed={less}
                    onClick={() => setLess(!less)}
                  >
                    {less && <Check />}
                    {t("quiet")}
                  </button>
                  <button
                    type="button"
                    className="lg-btn"
                    onClick={() => setOverlay("reset")}
                  >
                    <RefreshCw />
                    {t("refresh")}
                  </button>
                </div>
                <p>{t("introTip")}</p>
                <p>{t("hand")}</p>
                <button type="button" className="lg-btn primary" onClick={back}>
                  <ArrowLeft />
                  {t("back")}
                </button>
              </>
            )}
          </div>
        ) : screen === "guide" ? (
          <div className="lg-page lg-guide">
            <div className="lg-line">
              <h2>{t(complete ? "final" : "guide")}</h2>
              {!complete && (
                <button type="button" className="lg-btn" onClick={back}>
                  <ArrowLeft />
                  {t("back")}
                </button>
              )}
            </div>
            <p>{prompt}</p>
            <div className="lg-shelf">
              {animals.map((a) =>
                draft.found.includes(a.id) ? (
                  <button
                    type="button"
                    key={a.id}
                    disabled={busy}
                    className="lg-card"
                    aria-pressed={draft.follower === a.id}
                    aria-label={t("keep", { name: a.name }) + " · " + t(a.lamp)}
                    onClick={() => {
                      write({ ...draft, follower: a.id });
                      note("tap");
                    }}
                  >
                    {draft.follower === a.id && <Footprints size={18} />}
                    <Pixel id={a.id} />
                    <b>{a.name}</b>
                    <span>
                      <Pixel id={a.lamp} />
                      {t(a.lamp)}
                    </span>
                    <small>{t(isExample(a.id) ? "example" : "testCard")}</small>
                  </button>
                ) : (
                  <div key={a.id} className="lg-empty" aria-hidden="true">
                    ?
                  </div>
                ),
              )}
            </div>
            {complete && (
              <>
                <div className="lg-guide-bottom">
                  <div>
                    <h3>{t("stamp")}</h3>
                    <div className="lg-buttons">
                      {["leaf", "gem", "star"].map((m, i) => (
                        <button
                          type="button"
                          className="lg-btn"
                          key={m}
                          disabled={busy}
                          aria-pressed={draft.stamp === i}
                          aria-label={t("stamps." + i)}
                          onClick={() => write({ ...draft, stamp: i })}
                        >
                          <Pixel id={m} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h3>{t("reflect")}</h3>
                    <div className="lg-buttons">
                      {(["crown", "examples"] as const).map((r) => (
                        <button
                          type="button"
                          className="lg-btn"
                          key={r}
                          disabled={busy || saveState === "saved"}
                          aria-pressed={draft.reflection === r}
                          onClick={() => write({ ...draft, reflection: r })}
                        >
                          {t(r === "crown" ? "better" : "extra")}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="lg-line">
                  <h3 className="lg-cover">
                    <Pixel id={["leaf", "gem", "star"][draft.stamp]} />
                    {t("stamps." + draft.stamp)}
                  </h3>
                  <div className="lg-buttons">
                    <button
                      type="button"
                      className="lg-btn"
                      disabled={busy}
                      onClick={() => window.print()}
                      aria-label={t("paper")}
                    >
                      <Printer />
                    </button>
                    <button
                      type="button"
                      className="lg-btn"
                      disabled={busy}
                      onClick={() => {
                        setOverlay(null);
                        setPlace("lab");
                        setTested(false);
                      }}
                    >
                      <Sparkles />
                      {t("lab")}
                    </button>
                    {saveState === "saved" ? (
                      <b role="status">{t("saved")}</b>
                    ) : (
                      <button
                        type="button"
                        className="lg-btn primary"
                        disabled={!draft.reflection || busy}
                        onClick={finish}
                      >
                        {t(busy ? "savePending" : "finish")}
                        <Check />
                      </button>
                    )}
                  </div>
                </div>
                {saveState === "error" && <p role="alert">{t("error")}</p>}
              </>
            )}
          </div>
        ) : screen === "lab" ? (
          <>
            <Field
              custom
              zone={2}
              id={body}
              shape={mix}
              pick={tested ? remix.lamp : undefined}
            />
            <div className="lg-work">
              <div className="lg-line">
                <h2>{t("lab")}</h2>
                <button type="button" className="lg-btn" onClick={back}>
                  <ArrowLeft />
                  {t("guide")}
                </button>
              </div>
              <p role="status">{prompt}</p>
              <div className="lg-buttons">
                {(["crown", "coat"] as const).map((c) => (
                  <button
                    className="lg-btn"
                    type="button"
                    key={c}
                    onClick={() => {
                      const opts =
                        c === "crown"
                          ? ["leaf", "gem", "star"]
                          : ["spots", "stripes", "plain"];
                      setMix({
                        ...mix,
                        [c]: opts[(opts.indexOf(mix[c]) + 1) % opts.length],
                      });
                      setTested(false);
                    }}
                  >
                    {chip(c, mix)}
                    <RefreshCw size={15} />
                  </button>
                ))}
                <button
                  type="button"
                  className="lg-btn"
                  aria-label={t("mixAgain")}
                  onClick={() => {
                    setBody((body + 1) % animals.length);
                    setTested(false);
                  }}
                >
                  <Pixel id={body} shape={mix} />
                  <RefreshCw size={15} />
                </button>
              </div>
              <div className="lg-line">
                <div>
                  <small>{t("clue")}</small>
                  {clueButtons((c) => {
                    setLabClue(c);
                    setTested(false);
                  }, labClue)}
                </div>
                <button
                  type="button"
                  className="lg-btn primary"
                  onClick={() => {
                    setTested(true);
                    note(remix.lamp ? "yes" : "ask");
                  }}
                >
                  {t("test")}
                  <ArrowRight />
                </button>
              </div>
              {tested && (
                <>
                  <small>{t("count", { number: remix.matches.length })}</small>
                  {cardLine(remix.matches, false)}
                </>
              )}
            </div>
          </>
        ) : (
          <>
            <Field
              zone={zone}
              id={id}
              shape={animal}
              wish={training || screen === "result" ? animal.lamp : undefined}
              pick={
                screen === "result"
                  ? lamp
                  : screen === "keep"
                    ? animal.lamp
                    : undefined
              }
            />
            <div className="lg-work">
              <div className="lg-line">
                <div className="lg-tags">
                  <span className="lg-who">
                    {t(training ? "teach" : "newOne")}
                  </span>
                  {chip("crown", animal)}
                  {chip("coat", animal)}
                </div>
                <button type="button" className="lg-btn lg-back" onClick={back}>
                  <Undo2 size={18} />
                  {t("map")}
                </button>
              </div>
              <div className="lg-response">
                <p role="status">{prompt}</p>
                {screen === "choose" ? (
                  clueButtons((c) => {
                    setClue(c);
                    setPlace("guess");
                  })
                ) : screen === "guess" ? (
                  <div className="lg-buttons">
                    {lamps.map((l) => (
                      <button
                        key={l}
                        type="button"
                        className="lg-btn"
                        onClick={() => guess(l)}
                      >
                        <Pixel id={l} />
                        {t(l)}
                      </button>
                    ))}
                  </div>
                ) : screen === "keep" || success ? (
                  <button
                    type="button"
                    className="lg-btn primary"
                    onClick={collect}
                  >
                    <BookOpen />
                    {t(training ? "save" : "saveTest")}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="lg-btn primary"
                    onClick={again}
                  >
                    {t(lamp || id === 9 ? "retry" : "look")}
                    <ArrowRight />
                  </button>
                )}
              </div>
              {!training && (
                <>
                  {screen === "result" && (
                    <div className="lg-compare">
                      {answer && (
                        <span>
                          {t("picked")}
                          <Pixel id={answer} />
                          {t(answer)}
                        </span>
                      )}
                      {before && (
                        <span>
                          {t("old")}
                          <Pixel id={before} />
                          {t(before)}
                        </span>
                      )}
                      <span>
                        {t("model")}
                        {lamp ? (
                          <>
                            <Pixel id={lamp} />
                            {t(lamp)}
                          </>
                        ) : (
                          " ?"
                        )}
                      </span>
                      <span>
                        {t("wish", { name: animal.name })}
                        <Pixel id={animal.lamp} />
                        {t(animal.lamp)}
                      </span>
                    </div>
                  )}
                  <div className="lg-evidence">
                    <div>
                      <h3>{t("cards")}</h3>
                      {screen === "result" && (
                        <p>
                          {t(
                            practicePair(draft.found, animal)
                              ? "repeatPair"
                              : "newPair",
                          )}
                        </p>
                      )}
                      {id === 9 && screen === "result" && (
                        <p>
                          {t("twoClues", {
                            crown: t(
                              classify(cards, animal, "crown").lamp ?? "noVote",
                            ),
                            coat: t(
                              classify(cards, animal, "coat").lamp ?? "noVote",
                            ),
                          })}
                        </p>
                      )}
                      {screen !== "choose" && (
                        <small>
                          {t("clue")} · {t(clue)}
                        </small>
                      )}
                      {upper && id === 9 && screen === "result" && (
                        <p>{t("tally", pairCounts([...draft.found, id]))}</p>
                      )}
                      {upper && screen === "result" && (
                        <p>{t("count", { number: matches.length })}</p>
                      )}
                    </div>
                    {cardLine(cards, screen === "result")}
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </div>
      {noStorage && <p role="alert">{t("localFail")}</p>}
      <footer className="lg-foot">
        <div>
          <Compass size={17} />
          {screen === "map"
            ? t("hand")
            : onComplete
              ? t("mission")
              : t("preview")}
        </div>
        {listen}
      </footer>
    </section>
  );
}
