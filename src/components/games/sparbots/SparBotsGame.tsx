import { Votes } from "./Votes";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  BookOpen,
  Check,
  Layers,
  LockKeyhole,
  Printer,
  Sparkles,
} from "lucide-react";
import type { GameResult } from "../shared/GameShell";
import { useReducedGameEffects } from "../shared/useReducedGameEffects";
import CardBench from "./CardBench";
import TestBench from "./TestBench";
import { Bot, Light, MoveMark } from "./Bot";
import SparringArena from "./SparringArena";
import {
  addCard,
  FINISHES,
  FLOORS,
  MAX_CARDS,
  MOVES,
  POSES,
  LIGHTS,
  NAMES,
  newDraft,
  newRound,
  nextDecision,
  outcome,
  parseDraft,
  practiceTell,
  REFLECTIONS,
  referenceCards,
  serializeDraft,
  starterCards,
  step,
  storageKey,
  STYLES,
  tell,
  type Beat,
  type Draft,
  type Floor,
  type Move,
  type Round,
  type Signals,
} from "./model";
import "./sparbots.css";
import "./motion.css";

type Screen =
  | "tower"
  | "meet"
  | "show"
  | "corner"
  | "spar"
  | "reflect"
  | "card";
type Props = {
  config?: { gradeBand?: string };
  storageScope: string;
  onComplete?: (result: GameResult) => void | boolean | Promise<void | boolean>;
};

// The keyed inner game also isolates drafts when a preview/test changes students.
export default function SparBotsGame(props: Props) {
  return (
    <Game
      key={JSON.stringify([
        props.storageScope,
        props.config?.gradeBand === "g3_5",
      ])}
      {...props}
    />
  );
}
function Game({ config, storageScope, onComplete }: Props) {
  const { t } = useTranslation();
  const upper = config?.gradeBand === "g3_5";
  const draftKey = storageKey(storageScope, upper);
  const [tested, setTested] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(() => {
    try {
      return parseDraft(localStorage.getItem(draftKey)) ?? newDraft();
    } catch {
      return newDraft();
    }
  });
  const [saved, setSaved] = useState(draft);
  const [screen, setScreen] = useState<Screen>("tower");
  const heading = useRef<HTMLHeadingElement>(null);
  const [practice, setPractice] = useState(0);
  const [chosenMove, setChosenMove] = useState<Move | null>(null);
  const [round, setRound] = useState<Round>(newRound);
  const [wins, setWins] = useState<[number, number]>([0, 0]);
  const [last, setLast] = useState<Beat | null>(null);
  const [coachCard, setCoachCard] = useState(false);
  const [why, setWhy] = useState(false);
  const [notice, setNotice] = useState("");
  const [saveState, setSaveState] = useState<"" | "saved" | "saveError">("");
  const [benchKey, setBenchKey] = useState(0);
  const [editing, setEditing] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [finished, setFinished] = useState(false);
  const [finishError, setFinishError] = useState(false);
  const [finishReplay, setFinishReplay] = useState(0);
  const finishLatch = useRef(false);
  const effects = useReducedGameEffects();
  const target = upper ? 5 : 3;
  const deckKey = JSON.stringify([
    draft.cards.map(({ pose, light, move }) => [pose, light, move]),
    draft.floor,
    round.index,
  ]);
  const floor = draft.floor as Floor;
  const partner = t(`sparbots.partners.${FLOORS[floor].partner}`);
  const name = t("sparbots.botName", {
    style: t(`sparbots.styles.${draft.style}`),
    name: t(`sparbots.names.${draft.name}`),
  });
  useEffect(() => {
    heading.current?.focus();
  }, [screen]);
  function go(next: Screen) {
    setScreen(next);
    setNotice("");
    setEditing(false);
  }
  function update(next: Draft) {
    setDraft(next);
    setSaveState("");
  }
  function keep(next = draft): boolean {
    try {
      localStorage.setItem(draftKey, serializeDraft(next));
      setSaved(next);
      setSaveState("saved");
      return true;
    } catch {
      setSaveState("saveError");
      return false;
    }
  }
  function visit(id: Floor) {
    if (id > draft.cleared) return;
    if (id !== floor)
      update({ ...draft, floor: id, clue: "pose", cards: starterCards(id) });
    setRound(newRound());
    setWins([0, 0]);
    setLast(null);
    setWhy(false);
    go("meet");
  }
  function startPractice() {
    setPractice(0);
    setChosenMove(null);
    go("show");
  }
  function finishPractice(retain: boolean) {
    if (chosenMove === null) return;
    if (retain)
      update({
        ...draft,
        cards: addCard(
          draft.cards,
          practiceTell(floor, round.index, practice),
          chosenMove,
          "practice",
        ),
        revisions: Math.min(10000, draft.revisions + 1),
      });
    setChosenMove(null);
    if (practice === 5) {
      setBenchKey((k) => k + 1);
      go("corner");
    } else setPractice((p) => p + 1);
  }
  function playBeat(coach?: Move) {
    if (round.result || coachCard) return;
    const next = step(draft, round, target, coach);
    setRound(next);
    setLast(next.beats.at(-1)!);
    setCoachCard(next.beats.at(-1)!.coached);
  }
  function endRound() {
    if (!round.result || coachCard) return;
    const nextWins: [number, number] = [
      wins[0] + Number(round.result === "bot"),
      wins[1] + Number(round.result === "partner"),
    ];
    setWins(nextWins);
    if (nextWins[0] === 2) {
      setWhy(false);
      go("reflect");
    } else {
      const rematch = nextWins[1] === 2;
      setRound(
        newRound(rematch ? 0 : round.index + Number(round.result !== "draw")),
      );
      if (rematch) setWins([0, 0]);
      setBenchKey((k) => k + 1);
      go("corner");
    }
  }
  function reflect() {
    if (!why || !draft.reflection) return;
    const next = { ...draft, cleared: Math.max(draft.cleared, floor + 1) };
    update(next);
    keep(next);
    go("card");
  }
  async function finish() {
    if (finishLatch.current || draft.cleared !== 4 || !draft.reflection) return;
    if (!keep()) return;
    finishLatch.current = true;
    setFinishing(true);
    setFinishError(false);
    try {
      const result = await onComplete?.({
        gameKey: "sparbots",
        score: 1,
        total: 1,
        streakMax: 0,
        roundsCompleted: 4,
        gameSpecific: {
          cardsKept: draft.cards.length,
          revisions: draft.revisions,
          reflection: draft.reflection,
        },
      });
      if (result === false) throw new Error("Completion save failed");
      setFinished(true);
    } catch {
      setFinishError(true);
      finishLatch.current = false;
    } finally {
      setFinishing(false);
    }
  }
  const nextSignal =
    screen === "spar" ? tell(floor, round.index, round.beats.length) : null;
  const practiceSignal =
    screen === "show" ? practiceTell(floor, round.index, practice) : null;
  const moveButtons = (onMove: (move: Move) => void, coach = false) => (
    <div className="sparbots-moves">
      {MOVES.map((move) => (
        <button key={move} onClick={() => onMove(move)}>
          <MoveMark move={move} />
          {t(coach ? `sparbots.coachMoves.${move}` : `sparbots.moves.${move}`)}
        </button>
      ))}
    </div>
  );
  const signals = (signal: Signals) => (
    <div className="sparbots-signals">
      <span>{t(`sparbots.poses.${signal.pose}`)}</span>
      {floor > 0 && (
        <span>
          <Light shape={signal.light} />
          {t(`sparbots.lights.${signal.light}`)}
        </span>
      )}
    </div>
  );
  const beatDescription = (beat: Beat) =>
    t("sparbots.beatResult", {
      bot: beat.move ? t(`sparbots.moves.${beat.move}`) : t("sparbots.noMove"),
      partner: t(`sparbots.moves.${beat.signal.move}`),
      result: t(`sparbots.outcomes.${beat.outcome}`),
    });
  const trace = (beat: Beat) => (
    <div className="sparbots-explain">
      <strong>
        {t(
          beat.coached
            ? "sparbots.coachUsed"
            : !beat.move
              ? "sparbots.emptyDecision"
              : `sparbots.confidence.${beat.decision.confidence}`,
        )}
      </strong>
      <p>{beatDescription(beat)}</p>
      {!beat.coached && (
        <p>
          {t("sparbots.usedCards", {
            cards: beat.decision.voters.join(", ") || t("sparbots.none"),
          })}
        </p>
      )}
      {!beat.coached && beat.decision.tied && <p>{t("sparbots.tie")}</p>}
    </div>
  );

  return (
    <article
      className="sparbots"
      data-reduced-effects={effects.reducedEffects}
      data-specialty="AI"
    >
      <header className="sparbots-header">
        <div>
          <p className="sparbots-kicker">
            <Sparkles size={16} />
            {t("sparbots.kicker")}
          </p>
          <h1>{t("sparbots.title")}</h1>
        </div>
        <div className="sparbots-actions">
          <label className="sparbots-reduced">
            <input
              type="checkbox"
              checked={effects.reducedEffects}
              onChange={(e) => effects.setReducedEffects(e.target.checked)}
            />
            {t("sparbots.reduced")}
          </label>
          {screen !== "tower" && (
            <button onClick={() => go("tower")}>
              <Layers size={18} />
              {t("sparbots.tower")}
            </button>
          )}
        </div>
      </header>
      <nav className="sparbots-steps" aria-label={t("sparbots.stepsLabel")}>
        {["meet", "show", "corner", "spar", "reflect", "card"].map((s, i) => (
          <span key={s} aria-current={screen === s ? "step" : undefined}>
            <b>{i + 1}</b>
            {t(`sparbots.steps.${s}`)}
          </span>
        ))}
      </nav>
      <h2 ref={heading} tabIndex={-1} className="sparbots-screen-title">
        {t(`sparbots.screens.${screen}`)}
      </h2>
      {saveState && (
        <p role={saveState === "saveError" ? "alert" : "status"}>
          {t(`sparbots.${saveState}`)}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}

      {screen === "tower" && (
        <>
          <div className="sparbots-welcome">
            <div>
              <p className="sparbots-kicker">{t("sparbots.world")}</p>
              <h3>{t("sparbots.tagline")}</h3>
              <p>{t("sparbots.intro")}</p>
              <button
                className="sparbots-primary"
                onClick={() => visit(Math.min(draft.cleared, 3) as Floor)}
              >
                {t("sparbots.start")}
                <ArrowRight size={20} />
              </button>
            </div>
            <Bot motion="wave" />
          </div>
          <div className="sparbots-floors">
            {FLOORS.map((f, i) => (
              <button
                key={f.partner}
                disabled={i > draft.cleared}
                onClick={() => visit(i as Floor)}
              >
                <span className="sparbots-floor-number">
                  {i < draft.cleared ? (
                    <Check />
                  ) : i > draft.cleared ? (
                    <LockKeyhole />
                  ) : (
                    i + 1
                  )}
                </span>
                <span>
                  <small>{t("sparbots.floorNumber", { number: i + 1 })}</small>
                  <strong>{t(`sparbots.partners.${f.partner}`)}</strong>
                  <span>{t(`sparbots.floorIdeas.${f.partner}`)}</span>
                  <small>
                    {t(
                      i < draft.cleared
                        ? "sparbots.revisit"
                        : i > draft.cleared
                          ? "sparbots.floorLocked"
                          : "sparbots.floorOpen",
                    )}
                  </small>
                </span>
              </button>
            ))}
          </div>
          <div className="sparbots-actions">
            <button onClick={() => go("card")}>
              <BookOpen size={18} />
              {t("sparbots.myCard")}
            </button>
          </div>
          <details className="sparbots-teacher">
            <summary>{t("sparbots.teacher")}</summary>
            <p>{t("sparbots.teacherGuide")}</p>
            <p>{t("sparbots.unplugged")}</p>
          </details>
        </>
      )}

      {screen === "meet" && (
        <>
          <div className="sparbots-stage">
            <Bot partner motion="wave" />
            <div>
              <p className="sparbots-kicker">
                {t("sparbots.floorNumber", { number: floor + 1 })}
              </p>
              <h3>{partner}</h3>
              <p>{t(`sparbots.floorHints.${FLOORS[floor].partner}`)}</p>
              <p>{t("sparbots.rules")}</p>
            </div>
          </div>
          <fieldset>
            <legend>{t("sparbots.imagine")}</legend>
            <div className="sparbots-actions">
              {STYLES.map((style) => (
                <button
                  key={style}
                  aria-pressed={draft.style === style}
                  onClick={() => update({ ...draft, style })}
                >
                  {t(`sparbots.styles.${style}`)}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="sparbots-tells">
            {referenceCards(floor, round.index).map((card, i) => {
              const signal = practiceTell(floor, round.index, i);
              return (
                <div key={card.id}>
                  {signals(signal)}
                  <span>
                    {t("sparbots.partnerShows", {
                      move: t(`sparbots.moves.${signal.move}`),
                    })}
                  </span>
                </div>
              );
            })}
          </div>
          <button className="sparbots-primary" onClick={startPractice}>
            {t("sparbots.showExamples")}
            <ArrowRight size={20} />
          </button>
        </>
      )}

      {practiceSignal && (
        <>
          <p>{t("sparbots.practiceBeat", { number: practice + 1 })}</p>
          <div className="sparbots-stage">
            <Bot
              key={`${practice}-${chosenMove ?? "clue"}`}
              partner
              pose={practiceSignal.pose}
              motion={chosenMove ? practiceSignal.move : "still"}
            />
            <div>
              <h3>{partner}</h3>
              {signals(practiceSignal)}
              <p>
                {t("sparbots.partnerShows", {
                  move: t(`sparbots.moves.${practiceSignal.move}`),
                })}
              </p>
            </div>
          </div>
          <p>{t("sparbots.rules")}</p>
          {chosenMove === null ? (
            <>
              <h3>{t("sparbots.chooseMove")}</h3>
              {moveButtons(setChosenMove)}
            </>
          ) : (
            <div role="status">
              <div className="sparbots-practice-result">
                <Bot key={practice} motion={chosenMove} />
                <p>
                  {t("sparbots.practiceResult", {
                    move: t(`sparbots.moves.${chosenMove}`),
                    result: t(
                      `sparbots.outcomes.${outcome(chosenMove, practiceSignal.move)}`,
                    ),
                  })}
                </p>
              </div>
              <div className="sparbots-actions">
                <button
                  className="sparbots-primary"
                  disabled={draft.cards.length >= MAX_CARDS}
                  onClick={() => finishPractice(true)}
                >
                  {t("sparbots.keepCard")}
                </button>
                <button onClick={() => finishPractice(false)}>
                  {t("sparbots.toss")}
                </button>
              </div>
              {draft.cards.length >= MAX_CARDS && (
                <p>{t("sparbots.deckFull")}</p>
              )}
            </div>
          )}
        </>
      )}

      {screen === "corner" && (
        <>
          <p>{t("sparbots.cornerIntro")}</p>
          {floor === 3 && round.index > 0 && (
            <p className="sparbots-callout">{t("sparbots.shift")}</p>
          )}
          {last && (
            <details open>
              <summary>{t("sparbots.noticeBeat")}</summary>
              {signals(last.signal)}
              {trace(last)}
            </details>
          )}
          {!editing && (!upper || tested === deckKey) && (
            <Votes
              key={deckKey}
              draft={draft}
              round={round.index}
              upper={upper}
            />
          )}
          {upper && !editing && (
            <TestBench
              key={deckKey}
              draft={draft}
              round={round.index}
              done={tested === deckKey}
              onDone={() => setTested(deckKey)}
            />
          )}
          <div className="sparbots-actions">
            <button
              className="sparbots-primary"
              disabled={editing || (upper && tested !== deckKey)}
              onClick={() => {
                setRound(newRound(round.index));
                setCoachCard(false);
                setLast(null);
                go("spar");
              }}
            >
              {t("sparbots.train")}
              <Sparkles size={18} />
            </button>
            <button disabled={editing} onClick={startPractice}>
              {t("sparbots.practiceAgain")}
            </button>
            <button disabled={editing} onClick={() => keep()}>
              {t("sparbots.saveVersion")}
            </button>
            <button
              disabled={editing}
              onClick={() => {
                update({
                  ...saved,
                  cleared: Math.max(saved.cleared, draft.cleared),
                });
                setRound(newRound());
                setWins([0, 0]);
                setBenchKey((k) => k + 1);
                setNotice(t("sparbots.restored"));
              }}
            >
              {t("sparbots.restore")}
            </button>
          </div>
          {editing && <p>{t("sparbots.finishEdit")}</p>}
          <CardBench
            key={benchKey}
            draft={draft}
            round={round.index}
            reducedEffects={effects.reducedEffects}
            onKeep={(next) => {
              update(next);
              setBenchKey((k) => k + 1);
            }}
            onBusy={setEditing}
            onExit={() => go("tower")}
          />
        </>
      )}

      {nextSignal && (
        <>
          <p>{t("sparbots.botPlays")}</p>
          <p>{t("sparbots.rounds", { bot: wins[0], partner: wins[1] })}</p>
          <SparringArena
            draft={draft}
            round={round}
            target={target}
            botName={name}
            partnerName={partner}
            nextSignal={nextSignal}
          />
          {coachCard && last?.move && (
            <div className="sparbots-callout">
              <p>{t("sparbots.keepCoach")}</p>
              <div className="sparbots-actions">
                <button
                  disabled={draft.cards.length >= MAX_CARDS}
                  onClick={() => {
                    update({
                      ...draft,
                      cards: addCard(
                        draft.cards,
                        last.signal,
                        last.move!,
                        "coach",
                      ),
                      revisions: Math.min(10000, draft.revisions + 1),
                    });
                    setCoachCard(false);
                  }}
                >
                  {t("sparbots.keepCard")}
                </button>
                <button onClick={() => setCoachCard(false)}>
                  {t("sparbots.toss")}
                </button>
              </div>
              {draft.cards.length >= MAX_CARDS && (
                <p>{t("sparbots.deckFull")}</p>
              )}
            </div>
          )}
          {!round.result ? (
            <>
              <div className="sparbots-next-clue">
                <Bot partner pose={nextSignal.pose} motion="still" />
                <div>
                  <h3>{t("sparbots.nextClue")}</h3>
                  {signals(nextSignal)}
                </div>
              </div>
              {nextDecision(draft, round).confidence === "new" &&
                !round.coachUsed &&
                !coachCard && (
                  <div className="sparbots-callout">
                    <p>{t("sparbots.coachCall")}</p>
                    {moveButtons(playBeat, true)}
                  </div>
                )}
              <div className="sparbots-actions">
                <button
                  className="sparbots-primary"
                  disabled={coachCard}
                  onClick={() => playBeat()}
                >
                  {t("sparbots.nextBeat")}
                  <ArrowRight size={18} />
                </button>
                <button
                  disabled={coachCard}
                  onClick={() => {
                    setBenchKey((k) => k + 1);
                    go("corner");
                  }}
                >
                  {t("sparbots.pause")}
                </button>
              </div>
            </>
          ) : (
            <div className="sparbots-round-end">
              <h3>{t(`sparbots.roundEnd.${round.result}`)}</h3>
              <p>{t("sparbots.tryAgainKindly")}</p>
              <button
                className="sparbots-primary"
                disabled={coachCard}
                onClick={endRound}
              >
                {t(
                  wins[0] === 1 && round.result === "bot"
                    ? "sparbots.showWhy"
                    : "sparbots.toCorner",
                )}
              </button>
            </div>
          )}
          <div role="status" aria-atomic="true">
            {last && (
              <>
                <span className="sr-only">
                  {t("sparbots.lastBeat", { number: round.beats.length })}.{" "}
                </span>
                {trace(last)}
              </>
            )}
          </div>
        </>
      )}

      {screen === "reflect" && last && (
        <>
          <div className="sparbots-stage">
            <Bot motion={last.move ?? "idle"} />
            <div>
              <h3>{t("sparbots.replay")}</h3>
              {signals(last.signal)}
              {trace(last)}
            </div>
          </div>
          <h3>{t(last.coached ? "sparbots.whoHelped" : "sparbots.pickWhy")}</h3>
          {last.coached ? (
            <button aria-pressed={why} onClick={() => setWhy(true)}>
              {t("sparbots.coachUsed")}
            </button>
          ) : (
            <div className="sparbots-actions">
              {draft.cards.map((card) => (
                <button
                  key={card.id}
                  aria-pressed={why && last.decision.voters.includes(card.id)}
                  onClick={() => {
                    if (last.decision.voters.includes(card.id)) {
                      setWhy(true);
                      setNotice(t("sparbots.whyFound"));
                    } else setNotice(t("sparbots.whyTry"));
                  }}
                >
                  {t("sparbots.cardNumber", { number: card.id })} ·{" "}
                  {t(`sparbots.moves.${card.move}`)}
                </button>
              ))}
            </div>
          )}
          <fieldset>
            <legend>{t("sparbots.wonder")}</legend>
            {REFLECTIONS.map((reflection) => (
              <label className="sparbots-radio" key={reflection}>
                <input
                  type="radio"
                  name="reflection"
                  checked={draft.reflection === reflection}
                  onChange={() => update({ ...draft, reflection })}
                />
                {t(`sparbots.reflections.${reflection}`)}
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>{t("sparbots.friendlyFinish")}</legend>
            <div className="sparbots-actions">
              {FINISHES.map((finish) => (
                <button
                  aria-pressed={draft.finish === finish}
                  key={finish}
                  onClick={() => {
                    update({ ...draft, finish });
                    setFinishReplay((value) => value + 1);
                  }}
                >
                  {t(`sparbots.finishes.${finish}`)}
                </button>
              ))}
            </div>
            <div className="sparbots-friendly-finish" key={finishReplay}>
              <Bot motion={draft.finish} />
              <Bot partner motion={draft.finish} />
            </div>
          </fieldset>
          <button
            className="sparbots-primary"
            disabled={!why || !draft.reflection}
            onClick={reflect}
          >
            {t("sparbots.keepDiscovery")}
          </button>
        </>
      )}

      {screen === "card" && (
        <>
          <div className="sparbots-name-kit">
            <label>
              {t("sparbots.nameStyle")}
              <select
                value={draft.style}
                onChange={(e) =>
                  update({ ...draft, style: e.target.value as Draft["style"] })
                }
              >
                {STYLES.map((style) => (
                  <option key={style} value={style}>
                    {t(`sparbots.styles.${style}`)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("sparbots.nameBot")}
              <select
                value={draft.name}
                onChange={(e) =>
                  update({ ...draft, name: e.target.value as Draft["name"] })
                }
              >
                {NAMES.map((n) => (
                  <option key={n} value={n}>
                    {t(`sparbots.names.${n}`)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <section className="sparbots-bot-card">
            <div>
              <p className="sparbots-kicker">{t("sparbots.myCard")}</p>
              <h3>{name}</h3>
              <p>
                {t("sparbots.cardSummary", {
                  cards: draft.cards.length,
                  revisions: draft.revisions,
                })}
              </p>
              <p>
                {t("sparbots.watching", {
                  clue: t(`sparbots.clues.${draft.clue}`),
                })}
              </p>
              <p>{t("sparbots.floorsVisited", { count: draft.cleared })}</p>
              <p>{t(`sparbots.finishes.${draft.finish}`)} ✧</p>
            </div>
            <Bot motion={draft.finish} />
            <ul>
              {(draft.clue === "pose" ? POSES : LIGHTS).map((value) => (
                <li key={value}>
                  {t(
                    `sparbots.${draft.clue === "pose" ? "poses" : "lights"}.${value}`,
                  )}
                  :{" "}
                  {t(
                    draft.cards.some((c) => c[draft.clue] === value)
                      ? "sparbots.trained"
                      : "sparbots.unknown",
                  )}
                </li>
              ))}
            </ul>
            {draft.reflection && (
              <p>{t(`sparbots.reflections.${draft.reflection}`)}</p>
            )}
          </section>
          <p>{t("sparbots.localOnly")}</p>
          <div className="sparbots-actions">
            <button onClick={() => keep()}>{t("sparbots.saveVersion")}</button>
            <button onClick={() => window.print()}>
              <Printer size={18} />
              {t("sparbots.print")}
            </button>
            <button onClick={() => go("tower")}>
              {t("sparbots.nextFloor")}
              <ArrowRight size={18} />
            </button>
          </div>
          {draft.cleared === 4 && (
            <button
              className="sparbots-primary"
              disabled={finishing || finished || !draft.reflection}
              onClick={finish}
            >
              {t(
                finished
                  ? "sparbots.finished"
                  : finishing
                    ? "sparbots.finishing"
                    : "sparbots.finish",
              )}
            </button>
          )}
          {finishError && <p role="alert">{t("sparbots.finishError")}</p>}
        </>
      )}
    </article>
  );
}
