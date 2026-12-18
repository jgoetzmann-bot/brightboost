import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bookmark,
  Check,
  Compass,
  Lock,
  RotateCcw,
  Send,
  Settings,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import i18n from "@/i18n";
import InstructionReadAloud from "@/components/activities/InstructionReadAloud";
import { useReducedGameEffects } from "../shared/useReducedGameEffects";
import type { GameResult } from "../shared/GameShell";
import Bench, { PathStrip, PeekLab, comparePeek } from "./Bench";
import {
  CharmGlyph,
  Explorer,
  Friend,
  Lupa,
  OutcomeGlyph,
  StoneGlyph,
} from "./art";
import {
  MAX_TALLY,
  MIN_BEADS,
  NAME_KIT,
  STONES,
  VERBS,
  WHYS,
  answerLupa,
  bet,
  can,
  charms as charmsOf,
  decodePath,
  defend,
  donePlaces,
  finishResult,
  fresh,
  goBack,
  guess,
  keep,
  make,
  mayEdit,
  newSeed,
  outcomesOf,
  parse,
  place as placeStone,
  restart,
  revise,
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
  undo,
  walk,
  wonder,
  type BeadRun,
  type Bit,
  type Draft,
  type LagoonBand,
  type LagoonReflection,
  type Outcomes,
  type Slot,
  type Trial,
  type Why,
} from "./model";
import {
  COLS,
  NEEDS,
  PLACES,
  PLACE_ORDER,
  REEDS,
  ROWS,
  SHELLS,
  canVisit,
  isBoard,
  placeAt,
  route,
  same,
  tideStoneAt,
  walkable,
  type PlaceId,
  type Tile,
} from "./world";
import { createSound, type Cue } from "./sound";
import en from "./en.json";
import es from "./es.json";
import "./lagoon.css";

i18n.addResourceBundle("en", "lagoon", en);
i18n.addResourceBundle("es", "lagoon", es);

const OUTCOMES: Outcomes[] = ["zero", "one", "both"];
const REFLECTIONS: LagoonReflection[] = ["order", "peek", "again"];
const CELL = 32;
/** Headroom above the first row so the Far Light is drawn whole. */
const TOP = 20;
const STEP_MS = 320;
const OWN_PLACE = { slots: 4, tray: STONES } as const;

type Screen = "map" | "place" | "own";
type Overlay = "travel" | "lupa" | "settings" | "reset" | null;
type Props = {
  /** Keeps one learner's trail apart from another's on a shared device. */
  scope: string;
  band?: LagoonBand;
  /** A staff or public preview: playable, never credited. */
  preview?: boolean;
  /** Pins the stored seed for demonstrations and tests. */
  seed?: number;
  onComplete?: (r: GameResult) => void | boolean | Promise<void | boolean>;
};

export default function LupasLagoon({ band = "k2", ...props }: Props) {
  return <Lagoon key={storageKey(props.scope, band)} band={band} {...props} />;
}

function load(key: string, band: LagoonBand, seed?: number) {
  const start = () => fresh(band, seed ?? newSeed());
  try {
    const raw = localStorage.getItem(key);
    const saved = parse(raw, band);
    return { draft: saved ?? start(), failed: !!raw && !saved };
  } catch {
    return { draft: start(), failed: true };
  }
}

function Lagoon({
  scope,
  band,
  preview = false,
  seed,
  onComplete,
}: Props & { band: LagoonBand }) {
  const { t, i18n: locale } = useTranslation("lagoon");
  const language = locale.language?.startsWith("es") ? "es" : "en";
  const key = storageKey(scope, band);
  const [begun] = useState(() => load(key, band, seed));
  const [draft, setDraft] = useState(begun.draft);
  const live = useRef(draft);
  const [noStorage, setNoStorage] = useState(begun.failed);
  const [screen, setScreen] = useState<Screen>("map");
  const [at, setAt] = useState(0);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [tail, setTail] = useState<Tile>([draft.where[0] + 1, draft.where[1]]);
  const [facing, setFacing] = useState<1 | -1>(-1);
  const [notice, setNotice] = useState<string | null>(null);
  const [selected, setSelected] = useState(0);
  const [run, setRun] = useState<BeadRun | null>(null);
  const [step, setStep] = useState(-1);
  const [asked, setAsked] = useState(false);
  const [said, setSaid] = useState<"peekYesSaid" | "peekNoSaid" | null>(null);
  const [granted, setGranted] = useState(false);
  const [saveState, setSaveState] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [soundOn, setSoundOn] = useState(false);
  const [own, setOwn] = useState<{ start: Bit; trial: Trial }>(() => ({
    start: draft.made?.start ?? 0,
    trial: { path: draft.made?.latest ?? "____", bits: "" },
  }));
  const [ownName, setOwnName] = useState<[number, number]>(
    draft.made?.name ?? [0, 0],
  );
  const [showing, setShowing] = useState<"build" | "ask" | "check">("build");
  const [friendSaid, setFriendSaid] = useState<Outcomes | null>(null);
  const { reducedEffects: less, setReducedEffects: setLess } =
    useReducedGameEffects();
  const sending = useRef(false);
  const region = useRef<HTMLDivElement>(null);
  const lastScreen = useRef<string>("map");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [sound] = useState(createSound);

  const stations = stationsFor(band);
  const done = donePlaces(draft);
  const complete = trailDone(draft);
  const busy = step >= 0 || saveState === "saving";
  const mood = temper(draft);
  const charms = charmsOf(draft);

  const cue = (name: Cue) => {
    if (soundOn) sound.play(name);
  };
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      sound.close();
    },
    [sound],
  );
  function write(next: Draft) {
    if (next === live.current) return;
    live.current = next;
    setDraft(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setNoStorage(false);
    } catch {
      setNoStorage(true);
    }
  }
  const view = screen + ":" + at + ":" + (overlay ?? "");
  useLayoutEffect(() => {
    if (lastScreen.current === view) return;
    lastScreen.current = view;
    region.current?.focus({ preventScroll: true });
  }, [view]);

  // A control that goes away while focused (an answered question, a used
  // button) must not drop keyboard users onto the page body.
  const within = useRef(false);
  useEffect(() => {
    const away = (e: PointerEvent) => {
      if (!region.current?.contains(e.target as Node)) within.current = false;
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, []);
  useEffect(() => {
    const el = region.current;
    if (el && within.current && document.activeElement === document.body)
      el.focus({ preventScroll: true });
    within.current = !!el?.contains(document.activeElement);
  });

  // ── The map ────────────────────────────────────────────────────────────
  const standing = placeAt(draft.where);
  const openNow = PLACE_ORDER.filter(
    (id) => !done.has(id) && canVisit(id, done),
  );
  const friend = (id: PlaceId) => t("friends." + id);
  const lockedLine = (needs: readonly PlaceId[]) =>
    t("locked", {
      names: needs
        .filter((id) => !done.has(id))
        .map((id) => t("places." + id))
        .join(t("and")),
    });
  function stepTo(to: Tile) {
    const from = live.current.where;
    const next = walk(live.current, to);
    if (next === live.current) return false;
    if (to[0] !== from[0]) setFacing(to[0] > from[0] ? 1 : -1);
    setTail([from[0], from[1]]);
    setNotice(next.shells.length > live.current.shells.length ? "shell" : null);
    write(next);
    return true;
  }
  function tideLine(to: Tile) {
    const spot = placeAt(to);
    const stone = tideStoneAt(to);
    if (spot && isBoard(to)) setNotice(lockedLine(NEEDS[spot]));
    else if (stone) setNotice(lockedLine(stone.needs));
  }
  function move(dx: number, dy: number) {
    if (busy) return;
    clearTimers();
    const from = live.current.where;
    const to: Tile = [from[0] + dx, from[1] + dy];
    if (dx) setFacing(dx > 0 ? 1 : -1);
    if (walkable(to, donePlaces(live.current))) {
      if (stepTo(to)) cue("walk");
    } else tideLine(to);
  }
  function goTo(to: Tile) {
    if (busy) return;
    clearTimers();
    const steps = route(live.current.where, to, donePlaces(live.current));
    if (!steps) return tideLine(to);
    if (less) {
      // Arrive at once; Lupa stands where the last step began.
      steps.forEach((tile) => stepTo(tile));
      return;
    }
    steps.forEach((tile, i) =>
      timers.current.push(setTimeout(() => stepTo(tile), i * 130)),
    );
  }
  function travel(id: PlaceId) {
    clearTimers();
    const to = PLACES[id];
    if (!same(live.current.where, to)) {
      const from = live.current.where;
      const steps = route(from, to, donePlaces(live.current)) ?? [];
      const behind = steps.length > 1 ? steps[steps.length - 2] : from;
      write(walk(live.current, to));
      setTail([behind[0], behind[1]]);
    }
    setNotice(null);
    setOverlay(null);
  }
  function enter(id: PlaceId) {
    const i = PLACE_ORDER.indexOf(id);
    if (!canVisit(id, donePlaces(live.current))) return;
    clearTimers();
    const path = decodePath(live.current.stops[i].now.path) ?? [];
    const empty = path.findIndex((slot) => !slot);
    setAt(i);
    setSelected(empty < 0 ? 0 : empty);
    setRun(null);
    setStep(-1);
    setAsked(false);
    setSaid(null);
    setGranted(false);
    setNotice(null);
    setScreen("place");
  }
  function leave() {
    if (saveState === "saving") return;
    clearTimers();
    setStep(-1);
    setRun(null);
    setNotice(null);
    setScreen("map");
  }

  // ── A place ────────────────────────────────────────────────────────────
  const placeId = PLACE_ORDER[at];
  const station = stations[at];
  const stop = draft.stops[at];
  const independent = placeId === "light";
  const truth = can(station, stop.now);
  const counted = tally(stop.now);
  const need = MIN_BEADS[band];
  const idea = wonder(draft, band, at, independent);
  const placeDone = stop.solved.every((path) => path);
  const path = decodePath(stop.now.path) ?? [];

  function animate(result: BeadRun, slots: number) {
    setRun(result);
    if (less) {
      setStep(-1);
      cue(result.result ? "one" : "zero");
      return;
    }
    setStep(0);
    cue("step");
    for (let k = 1; k <= slots; k++)
      timers.current.push(
        setTimeout(() => {
          setStep(k);
          cue(k === slots ? (result.result ? "one" : "zero") : "step");
        }, k * STEP_MS),
      );
    timers.current.push(setTimeout(() => setStep(-1), (slots + 2) * STEP_MS));
  }
  function sendOne() {
    if (busy) return;
    const out = send(live.current, band, at);
    if (!out) return;
    clearTimers();
    setSaid(null);
    setGranted(false);
    write(out.draft);
    animate(out.run, station.slots);
  }
  function sendRest() {
    if (busy) return;
    let next = live.current;
    let last: BeadRun | null = null;
    while (next.stops[at].now.bits.length < need) {
      const out = send(next, band, at);
      if (!out) break;
      next = out.draft;
      last = out.run;
    }
    if (!last) return;
    clearTimers();
    setGranted(false);
    write(next);
    setRun(last);
    setStep(-1);
    cue(last.result ? "one" : "zero");
  }
  function change(next: Draft) {
    if (next === live.current) return;
    clearTimers();
    setStep(-1);
    setRun(null);
    setSaid(null);
    setGranted(false);
    write(next);
  }
  function answer(next: Draft) {
    const before = live.current.stops[at].solved.filter(Boolean).length;
    const settled = settle(next, band, at);
    const won = settled.stops[at].solved.filter(Boolean).length > before;
    if (won) cue("granted");
    setGranted(won);
    write(settled);
  }
  const wantsPeek =
    screen === "place" &&
    !asked &&
    !busy &&
    !placeDone &&
    station.tray.includes("peek") &&
    path[selected] === null &&
    path.slice(0, selected).includes("swirl") &&
    !path.includes("peek") &&
    mayEdit(stop, band, selected);

  const watching = step >= 0;
  const wishLine = (j: number) =>
    placeId === "light"
      ? t("wish.light" + lightKey(station.targets[j].want)) +
        (station.targets[j].need
          ? " " +
            t("wish.lightNeed", {
              stone: t("stones." + station.targets[j].need![0]),
            })
          : "")
      : t("wish." + placeId + (station.targets.length > 1 ? j : ""));
  const nextWish = stop.solved.findIndex((solved) => !solved);
  const ideaLine =
    screen !== "place"
      ? ""
      : watching
        ? t("watch")
        : said
          ? t(said)
          : wantsPeek
            ? t("peekAsk")
            : granted
              ? placeDone
                ? placeId === "point" &&
                  comparePeek(station.start, stop.now.path).withPeek ===
                    comparePeek(station.start, stop.now.path).withoutPeek
                  ? t("peekSame")
                  : t("learned." + placeId)
                : t("wonder.granted") + " " + wishLine(nextWish)
              : t("wonder." + idea, {
                  n:
                    idea === "more"
                      ? need - counted.total
                      : shown(stop.now) === "one"
                        ? 1
                        : 0,
                  friend: friend(placeId),
                  stone: t(
                    "stones." +
                      (station.targets.find((_, j) => !stop.solved[j])
                        ?.need?.[0] ?? "swirl"),
                  ),
                });

  // ── Finishing ──────────────────────────────────────────────────────────
  async function finish() {
    const result = finishResult(live.current, band);
    if (!result || sending.current || !onComplete || preview) return;
    if (live.current.credited) return;
    sending.current = true;
    setSaveState("saving");
    try {
      if ((await onComplete(result)) === false) throw new Error();
      write({ ...live.current, credited: true });
      setSaveState("saved");
      cue("granted");
    } catch {
      sending.current = false;
      setSaveState("error");
    }
  }

  // ── The learner's own trail ────────────────────────────────────────────
  const ownPath = decodePath(own.trial.path) ?? [];
  function ownEdit(next: Slot[]) {
    clearTimers();
    setStep(-1);
    setRun(null);
    setOwn({
      start: own.start,
      trial: { path: next.map(letter).join(""), bits: "" },
    });
    setFriendSaid(null);
    if (showing !== "build") setShowing("build");
  }
  function ownSend() {
    if (busy || own.trial.bits.length >= MAX_TALLY) return;
    const d = live.current;
    const result = sendBead(own.start, ownPath, d.seed, d.sent);
    write({ ...d, sent: Math.min(9999, d.sent + 1) });
    setOwn({
      ...own,
      trial: { ...own.trial, bits: own.trial.bits + result.result },
    });
    animate(result, OWN_PLACE.slots);
  }
  function ownKeep() {
    const d = live.current;
    write(
      d.made
        ? {
            ...revise(d, own.trial.path),
            made: {
              ...d.made,
              name: ownName,
              start: own.start,
              latest: own.trial.path,
            },
          }
        : make(d, {
            name: ownName,
            start: own.start,
            first: own.trial.path,
            latest: own.trial.path,
          }),
    );
    cue("granted");
  }
  const ownTitle =
    (t("nameA", { returnObjects: true }) as string[])[ownName[0]] +
    " " +
    (t("nameB", { returnObjects: true }) as string[])[ownName[1]];

  // ── Keys ───────────────────────────────────────────────────────────────
  function onKeyDown(e: React.KeyboardEvent) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === "Escape") {
      if (overlay) setOverlay(overlay === "reset" ? "settings" : null);
      else if (screen !== "map") leave();
      return;
    }
    if (overlay) return;
    const target = e.target as HTMLElement;
    const typing = !!target.closest("input, select, textarea, summary");
    const onControl = !!target.closest("button, a, summary");
    if (typing) return;
    if (screen === "map") {
      const k = e.key.toLowerCase();
      const dir: Record<string, [number, number]> = {
        arrowup: [0, -1],
        w: [0, -1],
        arrowdown: [0, 1],
        s: [0, 1],
        arrowleft: [-1, 0],
        a: [-1, 0],
        arrowright: [1, 0],
        d: [1, 0],
      };
      if (dir[k]) {
        e.preventDefault();
        move(...dir[k]);
      } else if ((k === "enter" || k === " ") && !onControl && standing) {
        e.preventDefault();
        enter(standing);
      }
      return;
    }
    if (screen === "place" && !busy) {
      const k = e.key.toLowerCase();
      const n = Number(e.key);
      if (n >= 1 && n <= station.slots) setSelected(n - 1);
      const stone = ({ f: "flip", s: "swirl", p: "peek" } as const)[k];
      if (stone && station.tray.includes(stone) && !station.exact)
        change(placeStone(live.current, band, at, selected, stone));
      if ((k === "backspace" || k === "delete") && !station.exact)
        change(placeStone(live.current, band, at, selected, null));
    }
  }

  const listen = (text: string) => (
    <InstructionReadAloud
      language={language}
      text={text}
      buttonClassName="ll-btn ll-read"
    />
  );
  const choiceRow = (
    pick: (o: Outcomes) => void,
    pressed: Outcomes | null,
    disabled = false,
  ) => (
    <div className="ll-choices">
      {OUTCOMES.map((o) => (
        <button
          type="button"
          key={o}
          className="ll-btn ll-choice"
          aria-pressed={pressed === o}
          disabled={disabled}
          onClick={() => pick(o)}
        >
          <OutcomeGlyph show={o} size={30} />
          {t("choices." + o)}
        </button>
      ))}
    </div>
  );
  const mapLine = complete
    ? t("map.done")
    : !done.size
      ? t("map.start")
      : openNow.length > 1
        ? t("map.choice")
        : t("map.next", {
            friend: friend(openNow[0]),
            place: t("places." + openNow[0]),
          });

  return (
    <section
      className="ll-game"
      data-less={less}
      data-band={band}
      lang={language}
      aria-label={t("title")}
      onKeyDown={onKeyDown}
    >
      <header className="ll-header">
        <div className="ll-brand">
          <Lupa size={40} mood={mood} charms={charms} />
          <div>
            <small>{preview ? t("preview") : t("lane")}</small>
            <h1>{t("title")}</h1>
          </div>
        </div>
        <div className="ll-tools">
          <button
            type="button"
            className="ll-tool"
            aria-label={t("travel")}
            disabled={busy}
            onClick={() => setOverlay(overlay === "travel" ? null : "travel")}
          >
            <Compass aria-hidden="true" />
          </button>
          <button
            type="button"
            className="ll-tool ll-bond"
            aria-label={t("lupa") + " " + charms.length + "/5"}
            disabled={busy}
            onClick={() => setOverlay(overlay === "lupa" ? null : "lupa")}
          >
            <CharmGlyph verb="keep" size={18} />
            <b aria-hidden="true">{charms.length}/5</b>
          </button>
          <button
            type="button"
            className="ll-tool"
            aria-label={t("settings")}
            disabled={busy}
            onClick={() =>
              setOverlay(overlay === "settings" ? null : "settings")
            }
          >
            <Settings aria-hidden="true" />
          </button>
        </div>
      </header>
      {noStorage && (
        <p className="ll-warn" role="status">
          {t("noStorage")}
        </p>
      )}
      <div className="ll-shell" tabIndex={-1} ref={region}>
        {overlay === "travel" && (
          <div className="ll-sheet" role="dialog" aria-label={t("travel")}>
            <SheetHead
              title={t("travel")}
              close={t("close")}
              onClose={() => setOverlay(null)}
            />
            <ul className="ll-places">
              {PLACE_ORDER.map((id) => {
                const openHere = canVisit(id, done);
                return (
                  <li key={id}>
                    <button
                      type="button"
                      className="ll-btn ll-place-btn"
                      disabled={!openHere}
                      aria-current={same(draft.where, PLACES[id])}
                      onClick={() => travel(id)}
                    >
                      <Friend place={id} awake={done.has(id)} size={40} />
                      <span>
                        <b>{t("places." + id)}</b>
                        <small>
                          {same(draft.where, PLACES[id])
                            ? t("here")
                            : done.has(id)
                              ? t("done")
                              : openHere
                                ? t("open")
                                : lockedLine(NEEDS[id])}
                        </small>
                      </span>
                      {done.has(id) ? (
                        <Check aria-hidden="true" />
                      ) : openHere ? null : (
                        <Lock aria-hidden="true" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {overlay === "lupa" && (
          <div className="ll-sheet" role="dialog" aria-label={t("lupa")}>
            <SheetHead
              title={t("lupa")}
              close={t("close")}
              onClose={() => setOverlay(null)}
            />
            <div className="ll-lupa-card">
              <Lupa size={112} mood={mood} charms={charms} />
              <div>
                <p>{t("lupaKnows", { n: charms.length })}</p>
                <p>{t("mood." + mood)}</p>
                <p>{t("shells", { n: draft.shells.length })}</p>
              </div>
            </div>
            <ul className="ll-charms">
              {VERBS.map((verb) => (
                <li key={verb} data-have={draft.bond[verb] > 0}>
                  <CharmGlyph verb={verb} size={28} />
                  <span>
                    <b>{t("charm." + verb)}</b>
                    <small>{t("charmHelp." + verb)}</small>
                  </span>
                  {draft.bond[verb] > 0 && <Check aria-hidden="true" />}
                </li>
              ))}
            </ul>
          </div>
        )}
        {(overlay === "settings" || overlay === "reset") && (
          <div className="ll-sheet" role="dialog" aria-label={t("settings")}>
            <SheetHead
              title={t("settings")}
              close={t("close")}
              onClose={() => setOverlay(null)}
            />
            {overlay === "reset" ? (
              <>
                <p>{t("resetAsk")}</p>
                <div className="ll-row">
                  <button
                    type="button"
                    className="ll-btn"
                    onClick={() => setOverlay("settings")}
                  >
                    {t("resetNo")}
                  </button>
                  <button
                    type="button"
                    className="ll-btn ll-danger"
                    onClick={() => {
                      clearTimers();
                      write(fresh(band, seed ?? newSeed()));
                      setTail([6, 8]);
                      setScreen("map");
                      setSaveState("idle");
                      sending.current = false;
                      setOwn({ start: 0, trial: { path: "____", bits: "" } });
                      setOverlay(null);
                    }}
                  >
                    {t("resetYes")}
                  </button>
                </div>
              </>
            ) : (
              <div className="ll-col">
                <button
                  type="button"
                  className="ll-btn"
                  aria-pressed={less}
                  onClick={() => setLess(!less)}
                >
                  {t("less")}
                </button>
                <button
                  type="button"
                  className="ll-btn"
                  aria-pressed={soundOn}
                  onClick={() => {
                    if (!soundOn) sound.play("granted");
                    setSoundOn(!soundOn);
                  }}
                >
                  {soundOn ? (
                    <Volume2 aria-hidden="true" />
                  ) : (
                    <VolumeX aria-hidden="true" />
                  )}
                  {t("sound")}
                </button>
                <button
                  type="button"
                  className="ll-btn"
                  onClick={() => setOverlay("reset")}
                >
                  <RotateCcw aria-hidden="true" />
                  {t("reset")}
                </button>
              </div>
            )}
          </div>
        )}

        {!overlay && screen === "map" && (
          <div className="ll-map">
            <svg
              className="ll-scene"
              viewBox={`0 ${-TOP} ${COLS * CELL} ${ROWS * CELL + TOP}`}
              role="img"
              aria-label={t("scene")}
            >
              <rect
                y={-TOP}
                width={COLS * CELL}
                height={ROWS * CELL + TOP}
                className="ll-sea"
              />
              {Array.from({ length: ROWS }, (_, y) => (
                <path
                  key={y}
                  d={`M0 ${y * CELL + 22}q8-5 16 0` + " t16 0".repeat(21)}
                  className="ll-ripple"
                />
              ))}
              {Array.from({ length: COLS * ROWS }, (_, n) => {
                const tile: Tile = [n % COLS, Math.floor(n / COLS)];
                const stone = tideStoneAt(tile);
                const up = walkable(tile, done);
                if (!isBoard(tile) && !stone) return null;
                return (
                  <g
                    key={n}
                    transform={`translate(${tile[0] * CELL} ${tile[1] * CELL})`}
                    onClick={() => goTo(tile)}
                    className="ll-tile"
                  >
                    {stone ? (
                      <ellipse
                        cx="16"
                        cy="17"
                        rx="11"
                        ry="9"
                        className={up ? "ll-tide ll-tide-up" : "ll-tide"}
                      />
                    ) : (
                      <>
                        <rect
                          x="1"
                          y="4"
                          width="30"
                          height="24"
                          rx="3"
                          className="ll-plank"
                        />
                        <path d="M1 12h30M1 20h30" className="ll-grain" />
                      </>
                    )}
                    <rect width="32" height="32" className="ll-hit" />
                  </g>
                );
              })}
              {REEDS.map(([x, y]) => (
                <path
                  key={x + "," + y}
                  d="M10 28c0-10 2-16 4-20M16 28c0-12 0-18 1-22M22 28c0-9-2-14-3-18"
                  transform={`translate(${x * CELL} ${y * CELL})`}
                  className="ll-reed"
                />
              ))}
              {SHELLS.map(([x, y], i) =>
                draft.shells.includes(i) ? null : (
                  <path
                    key={i}
                    d="M16 22c-5 0-7-4-5-8s8-4 10 0 0 8-5 8Zm0 0v-9m-3 8 1-8m5 8-1-8"
                    transform={`translate(${x * CELL} ${y * CELL})`}
                    className="ll-shell-art"
                  />
                ),
              )}
              {PLACE_ORDER.map((id) => {
                const [x, y] = PLACES[id];
                const openHere = canVisit(id, done);
                return (
                  <g
                    key={id}
                    transform={`translate(${x * CELL - 6} ${y * CELL - 14})`}
                    className="ll-site"
                    data-state={
                      done.has(id) ? "done" : openHere ? "open" : "closed"
                    }
                    onClick={() => goTo(PLACES[id])}
                  >
                    <circle cx="22" cy="24" r="21" className="ll-halo" />
                    <Friend place={id} awake={done.has(id)} size={44} />
                    {!openHere && (
                      <g transform="translate(30 2)" className="ll-pin">
                        <circle cx="7" cy="7" r="7" />
                        <path d="M4.5 7h5v4h-5Zm1-0.5V5a1.5 1.5 0 0 1 3 0v1.5" />
                      </g>
                    )}
                    {done.has(id) && (
                      <g
                        transform="translate(30 2)"
                        className="ll-pin ll-pin-ok"
                      >
                        <circle cx="7" cy="7" r="7" />
                        <path d="m4 7.5 2.2 2L10 5" />
                      </g>
                    )}
                  </g>
                );
              })}
              <g
                transform={`translate(${tail[0] * CELL} ${tail[1] * CELL - 6})`}
                className="ll-walker"
              >
                <Lupa size={32} mood={mood} charms={charms} />
              </g>
              <g
                transform={`translate(${draft.where[0] * CELL} ${draft.where[1] * CELL - 8})`}
                className="ll-walker"
              >
                <Explorer size={32} facing={facing} />
              </g>
            </svg>
            <div className="ll-panel">
              <div className="ll-says" role="status">
                <Lupa size={48} mood={mood} charms={charms} />
                <p>
                  {notice
                    ? notice === "shell"
                      ? t("shell")
                      : notice
                    : mapLine}
                </p>
                {listen(mapLine)}
              </div>
              <div className="ll-walk">
                <div className="ll-pad" role="group" aria-label={t("mapHelp")}>
                  {(
                    [
                      ["up", 0, -1, ArrowUp],
                      ["left", -1, 0, ArrowLeft],
                      ["down", 0, 1, ArrowDown],
                      ["right", 1, 0, ArrowRight],
                    ] as const
                  ).map(([name, dx, dy, Icon]) => (
                    <button
                      type="button"
                      key={name}
                      className={"ll-btn ll-dir ll-" + name}
                      aria-label={t(name)}
                      onClick={() => move(dx, dy)}
                    >
                      <Icon aria-hidden="true" />
                    </button>
                  ))}
                </div>
                <div className="ll-col">
                  {standing && canVisit(standing, done) ? (
                    <button
                      type="button"
                      className="ll-btn ll-primary"
                      onClick={() => enter(standing)}
                    >
                      <Friend
                        place={standing}
                        awake={done.has(standing)}
                        size={32}
                      />
                      {t("visit", { friend: friend(standing) })}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="ll-btn"
                      onClick={() => setOverlay("travel")}
                    >
                      <Compass aria-hidden="true" />
                      {t("travel")}
                    </button>
                  )}
                  <small className="ll-help">{t("mapHelp")}</small>
                </div>
              </div>
              {complete && (
                <div className="ll-finish">
                  <h2>{t("reflectAsk")}</h2>
                  <div className="ll-col">
                    {REFLECTIONS.map((r) => (
                      <button
                        type="button"
                        key={r}
                        className="ll-btn"
                        aria-pressed={draft.reflection === r}
                        disabled={saveState === "saving"}
                        onClick={() => write({ ...draft, reflection: r })}
                      >
                        {t("reflect." + r)}
                      </button>
                    ))}
                  </div>
                  <div className="ll-row">
                    <button
                      type="button"
                      className="ll-btn"
                      disabled={saveState === "saving"}
                      onClick={() => setScreen("own")}
                    >
                      {t("makeOwn")}
                    </button>
                    {onComplete && !preview && (
                      <button
                        type="button"
                        className="ll-btn ll-primary"
                        disabled={
                          !draft.reflection ||
                          draft.credited ||
                          saveState === "saving" ||
                          saveState === "saved"
                        }
                        onClick={finish}
                      >
                        {t(
                          saveState === "saving"
                            ? "saving"
                            : saveState === "saved" || draft.credited
                              ? "saved"
                              : "finish",
                        )}
                      </button>
                    )}
                  </div>
                  {preview && <p className="ll-help">{t("preview")}</p>}
                  {saveState === "error" && (
                    <p role="alert" className="ll-warn">
                      {t("saveError")}
                    </p>
                  )}
                </div>
              )}
              <details className="ll-grown">
                <summary>{t("grown")}</summary>
                <p>{t("grownAsk")}</p>
                <p>{t("grownScience")}</p>
                <p>{t("grownUnplugged")}</p>
                <p>{t("grownPrivacy")}</p>
              </details>
            </div>
          </div>
        )}

        {!overlay && screen === "place" && (
          <div className="ll-place" data-place={placeId} data-done={placeDone}>
            <div className="ll-who">
              <Friend
                place={placeId}
                awake={placeDone}
                size={64}
                title={friend(placeId)}
              />
              <div>
                <h2>{t("places." + placeId)}</h2>
                <ul className="ll-wishes">
                  {station.targets.map((target, j) => (
                    <li key={j} data-ok={!!stop.solved[j]}>
                      <span className="ll-chip">
                        <OutcomeGlyph show={target.want} size={26} />
                        {target.need?.map((stone) => (
                          <StoneGlyph key={stone} stone={stone} size={26} />
                        ))}
                      </span>
                      <span>{wishLine(j)}</span>
                      {stop.solved[j] && (
                        <>
                          <Check aria-hidden="true" />
                          <span className="ll-sr">{t("answered")}</span>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                className="ll-btn ll-back"
                aria-label={t("trail")}
                disabled={saveState === "saving"}
                onClick={leave}
              >
                <ArrowLeft aria-hidden="true" />
                <span>{t("trail")}</span>
              </button>
            </div>
            <Bench
              t={t}
              place={station}
              trial={stop.now}
              kept={stop.kept}
              run={run}
              step={step}
              busy={busy}
              selected={selected}
              onSelect={setSelected}
              locked={(slot) =>
                !mayEdit(stop, band, slot < 0 ? undefined : slot)
              }
              onPlace={(slot, stone) =>
                change(placeStone(live.current, band, at, slot, stone))
              }
              onSwap={(a, b) => {
                const next = swap(live.current, band, at, a, b);
                if (next !== live.current) setSelected(b);
                change(next);
              }}
              onUndo={
                stop.undo ? () => change(undo(live.current, at)) : undefined
              }
              mood={mood}
              charms={charms}
            />
            {placeId === "point" && stop.solved[0] && (
              <PeekLab t={t} start={station.start} code={stop.solved[0]} />
            )}
            {band === "k2" && stop.edits > 0 && (
              <p className="ll-help">{t("oneAtATime")}</p>
            )}
            <div className="ll-talk">
              <div className="ll-says" role="status">
                <p>
                  {run && step < 0 && (
                    <b>
                      {run.peeks.some((p) => p !== null) &&
                        t("peeked", {
                          n: run.peeks.find((p) => p !== null),
                        }) + " "}
                      {t("sees", { n: run.result })}{" "}
                    </b>
                  )}
                  {ideaLine}
                </p>
                {listen(ideaLine)}
              </div>
              {watching ? null : wantsPeek ? (
                <div className="ll-row">
                  <button
                    type="button"
                    className="ll-btn ll-primary"
                    onClick={() => {
                      setAsked(true);
                      change(
                        placeStone(
                          answerLupa(live.current, "peek"),
                          band,
                          at,
                          selected,
                          "peek",
                        ),
                      );
                      setSaid("peekYesSaid");
                    }}
                  >
                    <StoneGlyph stone="peek" size={28} />
                    {t("peekYes")}
                  </button>
                  <button
                    type="button"
                    className="ll-btn"
                    onClick={() => {
                      setAsked(true);
                      write(answerLupa(live.current, "wait"));
                      setSaid("peekNoSaid");
                    }}
                  >
                    {t("peekNo")}
                  </button>
                </div>
              ) : idea === "bet" ? (
                choiceRow((o) => write(bet(live.current, at, o)), stop.bet)
              ) : counted.total >= need &&
                (stop.guess === null || stop.guess !== truth) ? (
                <>
                  {idea !== "ask" && idea !== "streak" && (
                    <h3 className="ll-q">{t("ask")}</h3>
                  )}
                  {choiceRow(
                    (o) => answer(guess(live.current, at, o)),
                    stop.guess,
                    busy,
                  )}
                </>
              ) : band === "g3_5" &&
                stop.guess === truth &&
                counted.total >= need &&
                (idea === "why" || idea === "retryWhy") ? (
                <div className="ll-col">
                  {WHYS.map((why: Why) => (
                    <button
                      type="button"
                      key={why}
                      className="ll-btn"
                      aria-pressed={stop.why === why}
                      onClick={() => answer(defend(live.current, at, why))}
                    >
                      {t("whys." + why)}
                    </button>
                  ))}
                </div>
              ) : null}
              {band === "g3_5" && stop.bet && (
                <p className="ll-help">
                  {t("betSaid", { choice: t("choices." + stop.bet) })}
                </p>
              )}
              <div className="ll-row ll-actions">
                {placeDone && (
                  <button
                    type="button"
                    className={"ll-btn" + (granted ? " ll-primary" : "")}
                    onClick={leave}
                  >
                    <Check aria-hidden="true" />
                    {t("trail")}
                  </button>
                )}
                <button
                  type="button"
                  className={"ll-btn" + (granted ? "" : " ll-primary")}
                  disabled={
                    busy ||
                    counted.total >= MAX_TALLY ||
                    (band === "g3_5" && !stop.bet)
                  }
                  onClick={sendOne}
                >
                  <Send aria-hidden="true" />
                  {t("send")}
                </button>
                {band === "g3_5" &&
                  stop.bet &&
                  counted.total > 0 &&
                  counted.total < need && (
                    <button
                      type="button"
                      className="ll-btn"
                      disabled={busy}
                      onClick={sendRest}
                    >
                      {t("sendMore", { n: need - counted.total })}
                    </button>
                  )}
                <button
                  type="button"
                  className="ll-btn"
                  disabled={busy || !counted.total}
                  onClick={() => write(keep(live.current, at))}
                >
                  <Bookmark aria-hidden="true" />
                  {t("keep")}
                </button>
                {stop.kept && (
                  <button
                    type="button"
                    className="ll-btn"
                    disabled={busy}
                    onClick={() => change(goBack(live.current, at))}
                  >
                    <RotateCcw aria-hidden="true" />
                    {t("goBack")}
                  </button>
                )}
              </div>
              <div className="ll-row ll-foot">
                <button
                  type="button"
                  className="ll-link"
                  disabled={busy}
                  onClick={() => change(restart(live.current, band, at))}
                >
                  {t("again")}
                </button>
                {draft.ways.filter((w) => w.startsWith(station.id + ":"))
                  .length > 0 && (
                  <small>
                    {t("ways", {
                      n: draft.ways.filter((w) =>
                        w.startsWith(station.id + ":"),
                      ).length,
                    })}
                  </small>
                )}
              </div>
            </div>
          </div>
        )}

        {!overlay && screen === "own" && (
          <div className="ll-place ll-own">
            <div className="ll-who">
              <Lupa size={64} mood={mood} charms={charms} />
              <div>
                <h2>{t("ownTitle")}</h2>
                <p className="ll-help">{t("ownHelp")}</p>
              </div>
              <button
                type="button"
                className="ll-btn ll-back"
                aria-label={t("trail")}
                onClick={leave}
              >
                <ArrowLeft aria-hidden="true" />
                <span>{t("trail")}</span>
              </button>
            </div>
            <div className="ll-row ll-own-set">
              <button
                type="button"
                className="ll-btn"
                disabled={busy}
                onClick={() => {
                  clearTimers();
                  setRun(null);
                  setStep(-1);
                  setOwn({
                    start: own.start ? 0 : 1,
                    trial: { ...own.trial, bits: "" },
                  });
                }}
              >
                <OutcomeGlyph show={own.start ? "one" : "zero"} size={24} />
                {t("startAt", { n: own.start })}
              </button>
              <button
                type="button"
                className="ll-btn"
                aria-label={t("nextName") + ": " + ownTitle}
                onClick={() =>
                  setOwnName(
                    ownName[1] + 1 < NAME_KIT
                      ? [ownName[0], ownName[1] + 1]
                      : [(ownName[0] + 1) % NAME_KIT, 0],
                  )
                }
              >
                <b>{ownTitle}</b>
              </button>
            </div>
            <Bench
              t={t}
              place={{ ...OWN_PLACE, start: own.start }}
              trial={showing === "ask" ? { ...own.trial, bits: "" } : own.trial}
              kept={null}
              run={showing === "ask" ? null : run}
              step={step}
              busy={busy}
              selected={Math.min(selected, OWN_PLACE.slots - 1)}
              onSelect={setSelected}
              locked={() => false}
              onPlace={(slot, stone) =>
                ownEdit(ownPath.map((s, i) => (i === slot ? stone : s)))
              }
              onSwap={() => {}}
              mood={mood}
              charms={charms}
            />
            <div className="ll-talk">
              {showing === "build" ? (
                <>
                  <div className="ll-says" role="status">
                    <p>
                      {run && step < 0
                        ? t("sees", { n: run.result })
                        : t("wonder.send")}
                    </p>
                  </div>
                  <div className="ll-row ll-actions">
                    <button
                      type="button"
                      className="ll-btn ll-primary"
                      disabled={busy || own.trial.bits.length >= MAX_TALLY}
                      onClick={ownSend}
                    >
                      <Send aria-hidden="true" />
                      {t("send")}
                    </button>
                    <button
                      type="button"
                      className="ll-btn"
                      disabled={busy}
                      onClick={ownKeep}
                    >
                      <Bookmark aria-hidden="true" />
                      {t("keepMine")}
                    </button>
                    <button
                      type="button"
                      className="ll-btn"
                      disabled={busy}
                      onClick={() => {
                        setFriendSaid(null);
                        setRun(null);
                        setOwn({ ...own, trial: { ...own.trial, bits: "" } });
                        setShowing("ask");
                      }}
                    >
                      {t("show")}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="ll-says" role="status">
                    <p>
                      {showing === "ask"
                        ? t("showAsk")
                        : t("said", {
                            choice: t("choices." + friendSaid),
                          }) +
                          " " +
                          (own.trial.bits.length < MIN_BEADS[band]
                            ? t("showCheck")
                            : t("showTruth", {
                                choice: t(
                                  "choices." + outcomesOf(own.start, ownPath),
                                ),
                              }))}
                    </p>
                  </div>
                  {showing === "ask" &&
                    choiceRow((o) => {
                      setFriendSaid(o);
                      setShowing("check");
                    }, friendSaid)}
                  <div className="ll-row ll-actions">
                    {showing === "check" && (
                      <button
                        type="button"
                        className="ll-btn ll-primary"
                        disabled={busy || own.trial.bits.length >= MAX_TALLY}
                        onClick={ownSend}
                      >
                        <Send aria-hidden="true" />
                        {t("send")}
                      </button>
                    )}
                    <button
                      type="button"
                      className="ll-btn"
                      disabled={busy}
                      onClick={() => setShowing("build")}
                    >
                      {t("showDone")}
                    </button>
                  </div>
                </>
              )}
              {draft.made && (
                <ul className="ll-made">
                  <li>
                    <small>{t("first")}</small>
                    <PathStrip
                      t={t}
                      start={draft.made.start}
                      code={draft.made.first}
                    />
                  </li>
                  <li>
                    <small>{t("latest")}</small>
                    <PathStrip
                      t={t}
                      start={draft.made.start}
                      code={draft.made.latest}
                    />
                  </li>
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

const letter = (stone: Slot) =>
  stone === "flip"
    ? "F"
    : stone === "swirl"
      ? "S"
      : stone === "peek"
        ? "P"
        : "_";
const lightKey = (want: Outcomes) =>
  want === "zero" ? "0" : want === "both" ? "1" : "2";

function SheetHead({
  title,
  close,
  onClose,
}: {
  title: string;
  close: string;
  onClose: () => void;
}) {
  return (
    <div className="ll-sheet-head">
      <h2>{title}</h2>
      <button
        type="button"
        className="ll-tool"
        aria-label={close}
        onClick={onClose}
      >
        <X aria-hidden="true" />
      </button>
    </div>
  );
}
