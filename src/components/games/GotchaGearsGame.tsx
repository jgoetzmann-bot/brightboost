import {
  ANSWER_MS,
  RETRY_MS,
  usePracticeRound,
} from "./shared/usePracticeRound";
/**
 * Gotcha Gears — React catching game (replaces Unity version).
 *
 * Items fall from the top of a play-field. The student reads a clue,
 * then clicks/taps the correct falling gear before it leaves the screen.
 * Wrong picks and misses cost lives.
 */
import { useState, useCallback, useEffect, useRef, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { PracticeRemix, PracticeTools } from "./shared/PracticeTools";
import GameShell, { GameResult, MissionBriefing } from "./shared/GameShell";
import {
  pickLocale,
  resolveText,
  type LocalizedField,
} from "@/utils/localizedContent";
import type { TFunction } from "i18next";
import "./shared/game-effects.css";

// ── Types ──────────────────────────────────────────────────────────────────

interface GearRound {
  clueText?: LocalizedField;
  correctLabel?: LocalizedField;
  distractors: LocalizedField[] | Partial<Record<string, string[]>>;
  hint?: LocalizedField;
  // Legacy field names
  clue?: LocalizedField;
  correctAnswer?: LocalizedField;
}

interface GotchaGearsConfig {
  gameKey?: string;
  gradeBand?: GradeBand;
  roundsGradeBand?: GradeBand;
  roundsByBand?: Partial<Record<GradeBand, GearRound[]>>;
  settings?: {
    lives?: number;
    speed?: number;
    speedRamp?: number;
    maxSpeed?: number;
  };
  rounds?: GearRound[];
}

interface FallingGear {
  id: string;
  label: string;
  correct: boolean;
  x: number; // 0-100 percent
  y: number; // px from top
  speed: number; // px per frame
}

// ── Built-in content (grade-band aware) ──────────────────────────────────

import {
  getGradeBand,
  GOTCHA_GEARS_CONTENT,
  type GradeBand,
} from "./gradeBandContent";

// ── Helpers ────────────────────────────────────────────────────────────────

function resolveField(t: TFunction, field: LocalizedField): string {
  if (!field) return "";
  if (typeof field === "string") return field;
  return resolveText(t, field, "");
}

function isKey(field: LocalizedField, key: string) {
  return !!field && typeof field === "object" && field.i18nKey === key;
}

// Recognize only the unchanged legacy seed. Existing databases do not need a
// reseed; edited/custom rounds retain their authored meaning unless band-tagged.
function isLegacyK2Seed(rounds: GearRound[]) {
  return (
    rounds.length === 7 &&
    rounds.every((round, index) => {
      const prefix = `content.gotchaGame.r${index + 1}`;
      return (
        isKey(round.clueText, `${prefix}.clue`) &&
        isKey(round.correctLabel, `${prefix}.correct`) &&
        isKey(round.hint, `${prefix}.hint`) &&
        Array.isArray(round.distractors) &&
        round.distractors.length === 2 &&
        round.distractors.every((field, i) =>
          isKey(field, `${prefix}.d${i + 1}`),
        )
      );
    })
  );
}

function selectRounds(config: GotchaGearsConfig): GearRound[] {
  const band = getGradeBand(config);
  const authored = config.roundsByBand?.[band];
  if (authored?.length) return authored;
  if (config.rounds?.length) {
    const roundsBand =
      config.roundsGradeBand ??
      (isLegacyK2Seed(config.rounds) ? "k2" : undefined);
    if (!roundsBand || roundsBand === band) return config.rounds;
  }
  return GOTCHA_GEARS_CONTENT[band];
}

export function calculateGotchaCatchScore(streak: number): number {
  return 10 * (streak + 1);
}

export function buildGotchaCompletionPayload(params: {
  score: number;
  roundsLength: number;
  maxStreak: number;
  roundsCompleted: number;
  correctCount: number;
  attempts: number;
}): GameResult {
  return {
    gameKey: "gotcha_gears_unity",
    score: params.score,
    total: params.roundsLength,
    streakMax: params.maxStreak,
    roundsCompleted: params.roundsCompleted,
    // Points retain their arcade/personal-best unit. Accuracy counts choices;
    // unfinished rounds remain in its denominator, so stopping early cannot
    // turn one catch into perfect mastery. Wrong picks and misses are attempts.
    accuracy:
      params.roundsLength > 0
        ? (100 * params.correctCount) /
          Math.max(params.roundsLength, params.attempts)
        : 0,
    gameSpecific: {
      correctCount: params.correctCount,
      attempts: params.attempts,
      requiredRounds: params.roundsLength,
    },
  };
}

const FIELD_W = 560;
const FIELD_H = 420;
const GEAR_H = 52; // gear pill height
const GEAR_MIN_W = 100; // min pill width — ensures labels are readable

// ── Falling-gear play field ───────────────────────────────────────────────

function GearField({
  gears,
  onCatch,
}: {
  gears: FallingGear[];
  onCatch: (id: string) => void;
}) {
  return (
    <div
      className="relative rounded-2xl overflow-hidden border-2 border-slate-200 bg-gradient-to-b from-sky-100 via-sky-50 to-white mx-auto select-none shadow-lg"
      style={{ width: FIELD_W, height: FIELD_H, maxWidth: "100%" }}
    >
      {/* Decorative cogs in background */}
      <div className="absolute inset-0 opacity-5 pointer-events-none text-8xl flex items-center justify-center gap-8">
        <span>{"⚙️"}</span>
        <span>{"🔧"}</span>
        <span>{"⚙️"}</span>
      </div>

      {gears.map((g) => (
        <button
          key={g.id}
          type="button"
          className="absolute flex items-center gap-1.5 rounded-full font-bold text-sm shadow-lg transition-transform hover:scale-110 active:scale-90 cursor-pointer px-3 py-1 whitespace-nowrap bg-gradient-to-r from-slate-200 to-slate-300 text-slate-800 border-2 border-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-800"
          style={{
            minWidth: GEAR_MIN_W,
            height: GEAR_H,
            left: `calc(${g.x}% - ${GEAR_MIN_W / 2}px)`,
            top: g.y,
          }}
          onClick={() => onCatch(g.id)}
        >
          <span className="text-lg flex-shrink-0">{"⚙️"}</span>
          <span>{g.label}</span>
        </button>
      ))}
    </div>
  );
}

// ── Core game ─────────────────────────────────────────────────────────────

function GotchaGearsCore({
  config,
  onFinish,
  reducedEffects,
}: {
  reducedEffects: boolean;
  config: GotchaGearsConfig;
  onFinish: (result: GameResult) => void;
}) {
  const { t } = useTranslation();

  const rounds = useMemo(() => {
    return selectRounds(config).map((r) => ({
      clue: resolveField(t, r.clueText ?? r.clue),
      correct: resolveField(t, r.correctLabel ?? r.correctAnswer),
      distractors: (Array.isArray(r.distractors)
        ? r.distractors
        : pickLocale(r.distractors ?? {}, [])
      ).map((d) => resolveField(t, d)),
      hint: resolveField(t, r.hint),
    }));
  }, [config, t]);

  const practice = usePracticeRound();
  const isPractice = getGradeBand(config) === "k2";
  const [attempt, setAttempt] = useState(0);
  const [moving, setMoving] = useState(false);
  const [learned, setLearned] = useState("");
  const baseSpeed = config?.settings?.speed ?? 0.55;
  const speedRamp = config?.settings?.speedRamp ?? 0.04;
  const maxSpeed = config?.settings?.maxSpeed ?? 1.4;
  const maxLives = config?.settings?.lives ?? 3;

  const [roundIdx, setRoundIdx] = useState(0);
  const [lives, setLives] = useState(maxLives);
  const livesRef = useRef(maxLives);
  const stats = useRef({
    score: 0,
    streak: 0,
    maxStreak: 0,
    correctCount: 0,
    attempts: 0,
    roundsCompleted: 0,
  });
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [gears, setGears] = useState<FallingGear[]>([]);
  const gearsRef = useRef<FallingGear[]>([]);
  const lastLayout = useRef<{
    round: (typeof rounds)[number];
    labels: string[];
  } | null>(null);
  const [feedback, setFeedback] = useState<{
    text: string;
    type: "correct" | "wrong";
  } | null>(null);
  const [gameOver, setGameOver] = useState(false);
  const [roundComplete, setRoundComplete] = useState(false);
  const resolved = useRef(false);
  const finished = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const round = rounds[roundIdx];

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
    },
    [],
  );

  const finishGame = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    onFinish(
      buildGotchaCompletionPayload({
        ...stats.current,
        roundsLength: rounds.length,
      }),
    );
  }, [rounds.length, onFinish]);

  const advanceRound = useCallback(() => {
    if (livesRef.current <= 0 || finished.current) return;
    practice.reset();
    if (roundIdx + 1 >= rounds.length) finishGame();
    else {
      setAttempt(0);
      setRoundIdx(roundIdx + 1);
    }
  }, [roundIdx, rounds.length, finishGame, practice]);

  const endRound = useCallback(
    (delay: number) => {
      resolved.current = true;
      stats.current.roundsCompleted++;
      setRoundComplete(true);
      timers.current.push(
        setTimeout(() => {
          setFeedback(null);
          advanceRound();
        }, delay),
      );
    },
    [advanceRound],
  );

  const loseLife = useCallback(() => {
    livesRef.current--;
    setLives(livesRef.current);
    stats.current.streak = 0;
    setStreak(0);
    if (livesRef.current <= 0) setGameOver(true);
  }, []);

  const practiceMiss = useCallback(() => {
    resolved.current = true;
    stats.current.streak = 0;
    setStreak(0);
    gearsRef.current = [];
    setGears([]);
    const retry = practice.miss() === "retry";
    setFeedback({
      text: retry
        ? round.hint || t("games.practice.retry")
        : t("games.practice.answer", { answer: round.correct }),
      type: "wrong",
    });
    if (!retry) {
      endRound(ANSWER_MS);
      return;
    }
    setRoundComplete(true);
    practice.after(RETRY_MS, () => {
      setFeedback(null);
      setAttempt((n) => n + 1);
    });
  }, [practice, round, t, endRound]);

  // Spawn each round once. Animation and clicks use the same current gear list
  // so rapid input cannot count one gear twice before React renders again.
  useEffect(() => {
    if (!round) return;
    // Keep the same word in the same place while a learner replays a clue.
    const labels =
      isPractice && lastLayout.current?.round === round
        ? lastLayout.current.labels
        : [round.correct, ...round.distractors].sort(() => Math.random() - 0.5);
    lastLayout.current = { round, labels };
    const speed = Math.min(baseSpeed + roundIdx * speedRamp, maxSpeed);
    const slotWidth = 90 / labels.length;
    const next = labels.map((label, i) => ({
      id: `${roundIdx}-${i}`,
      label,
      correct: label === round.correct,
      x: 5 + slotWidth * i + slotWidth / 2 + (Math.random() * 6 - 3),
      y: -GEAR_H - Math.random() * 50,
      speed: speed * (0.85 + Math.random() * 0.3),
    }));
    gearsRef.current = next;
    setGears(next);
    resolved.current = false;
    setRoundComplete(false);
  }, [round, roundIdx, attempt, baseSpeed, speedRamp, maxSpeed, isPractice]);

  useEffect(() => {
    if (isPractice || gameOver || roundComplete) return;
    let frame = 0;
    const animate = () => {
      if (resolved.current || finished.current) return;
      const next = gearsRef.current.map((g) => ({ ...g, y: g.y + g.speed }));
      if (next.length > 0 && next.every((g) => g.y >= FIELD_H + GEAR_H)) {
        stats.current.attempts++;
        loseLife();
        gearsRef.current = [];
        setGears([]);
        setFeedback({
          text:
            round?.hint ||
            t("games.gotchaGears.missed", {
              defaultValue: "Missed! Try to catch faster!",
            }),
          type: "wrong",
        });
        endRound(1200);
        return;
      }
      gearsRef.current = next;
      setGears(next);
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [gameOver, roundComplete, round, loseLife, endRound, t, isPractice]);

  const handleCatch = useCallback(
    (gearId: string) => {
      if (resolved.current || finished.current || livesRef.current <= 0) return;
      const gear = gearsRef.current.find((g) => g.id === gearId);
      if (!gear) return;
      stats.current.attempts++;
      if (gear.correct) {
        stats.current.score += calculateGotchaCatchScore(stats.current.streak);
        stats.current.streak++;
        stats.current.maxStreak = Math.max(
          stats.current.maxStreak,
          stats.current.streak,
        );
        stats.current.correctCount++;
        if (isPractice) setLearned(round.hint || round.correct);
        setScore(stats.current.score);
        setStreak(stats.current.streak);
        gearsRef.current = [];
        setGears([]);
        const text = t("games.gotchaGears.correct", {
          defaultValue: "Got it!",
        });
        setFeedback({
          text:
            stats.current.streak > 1
              ? `${text} x${stats.current.streak}`
              : text,
          type: "correct",
        });
        endRound(800);
      } else {
        if (isPractice) {
          practiceMiss();
          return;
        }
        gearsRef.current = gearsRef.current.filter((g) => g.id !== gearId);
        setGears(gearsRef.current);
        loseLife();
        setFeedback({
          text:
            round?.hint ||
            t("games.gotchaGears.wrong", { defaultValue: "Not that one!" }),
          type: "wrong",
        });
        if (livesRef.current <= 0) {
          resolved.current = true;
          stats.current.roundsCompleted++;
        }
      }
    },
    [round, loseLife, endRound, t, isPractice, practiceMiss],
  );

  if (gameOver) {
    return (
      <div className="text-center space-y-5 py-8 slide-up-fade">
        <div className="text-6xl bounce-in">{"⚙️"}</div>
        <h3 className="text-2xl font-extrabold text-slate-800">
          {t("games.gotchaGears.gameOver", { defaultValue: "Great Effort!" })}
        </h3>
        <p className="text-lg text-slate-600">
          {t("games.gotchaGears.scoreLabel", { defaultValue: "Gears Caught" })}:{" "}
          <span className="font-bold text-amber-600">
            {stats.current.correctCount}
          </span>
        </p>
        <button
          className="px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold rounded-xl shadow-lg hover:scale-105 active:scale-95 transition-transform"
          onClick={finishGame}
        >
          {t("games.gotchaGears.finish", { defaultValue: "Finish" })}
        </button>
      </div>
    );
  }

  if (!round) return null;

  return (
    <div className="space-y-3">
      {/* HUD */}
      <div className="bg-gradient-to-r from-amber-100 to-orange-100 px-5 py-3 rounded-xl font-extrabold text-lg text-center shadow border border-amber-200 text-slate-800">
        {"🔍"} {round.clue}
      </div>
      <div className="flex items-center justify-between text-sm px-1">
        <span className="flex items-center gap-1 px-3 py-1 bg-amber-100 text-amber-800 rounded-full font-bold">
          {"⭐"} {score}
        </span>
        {streak > 1 && (
          <span className="flex items-center gap-1 px-3 py-1 bg-orange-100 text-orange-700 rounded-full font-bold">
            {"🔥"} x{streak}
          </span>
        )}
        {!isPractice && (
          <span className="flex items-center gap-1 px-3 py-1 bg-pink-50 text-pink-700 rounded-full">
            {Array.from({ length: Math.max(0, lives) }, (_, i) => (
              <span key={i}>{"❤️"}</span>
            ))}
          </span>
        )}
        <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-medium">
          {roundIdx + 1}/{rounds.length}
        </span>
      </div>

      {/* Play field */}
      {isPractice ? (
        <>
          <div className="bb-track" aria-hidden="true">
            <span className="text-3xl">🤖</span>
            {rounds.map((_, i) => (
              <i
                key={i}
                className={i < stats.current.correctCount ? "on" : ""}
              />
            ))}
            <span>⚡</span>
          </div>
          <PracticeTools
            text={
              round.clue +
              " " +
              gears.map((gear) => gear.label).join(". ") +
              (feedback ? " " + feedback.text : "")
            }
            moving={moving && !reducedEffects}
            toggle={reducedEffects ? undefined : () => setMoving((x) => !x)}
          />
          <div
            className={
              "bb-picks bb-gears" +
              (moving && !reducedEffects ? " bb-moving" : "")
            }
          >
            {gears.map((gear) => (
              <button
                type="button"
                key={gear.id}
                onClick={() => handleCatch(gear.id)}
              >
                <span>⚙️</span> {gear.label}
              </button>
            ))}
            {feedback && (
              <div className="col-span-full m-auto text-center font-extrabold text-slate-900">
                {feedback.type === "correct" ? "🤖 ✓" : "💡"}{" "}
                {feedback.type === "correct" ? round.correct : round.clue}
              </div>
            )}
          </div>
          {!feedback && ((attempt > 0 && round.hint) || learned) && (
            <p className="text-center font-bold text-slate-700">
              {attempt > 0 && round.hint ? "💡 " + round.hint : "✓ " + learned}
            </p>
          )}
        </>
      ) : (
        <GearField gears={gears} onCatch={handleCatch} />
      )}

      {/* Feedback */}
      {feedback && (
        <div
          role="status"
          className={`text-center py-2 rounded-xl font-bold text-sm ${
            feedback.type === "correct"
              ? "bg-green-100 text-green-800 bounce-in"
              : "bg-red-100 text-red-800 shake"
          }`}
        >
          {feedback.text}
        </div>
      )}
    </div>
  );
}

// ── Export ─────────────────────────────────────────────────────────────────

export default function GotchaGearsGame({
  config,
  onComplete,
}: {
  config?: GotchaGearsConfig;
  onComplete?: (result: GameResult) => void;
}) {
  const { t } = useTranslation();
  const gameConfig: GotchaGearsConfig = config ?? {};

  const briefing: MissionBriefing = {
    title: pickLocale(
      { en: "Gear Grab!", es: "¡Atrapa los engranajes!" },
      "Gear Grab!",
    ),
    story: pickLocale(
      {
        es: "¡Los engranajes de Gearbot caen del cielo! Lee la pista y atrapa el engranaje correcto antes de que toque el suelo.",
        en: "Gearbot's gears are falling from the sky! Read the clue and catch the right gear before it hits the ground.",
      },
      "Gearbot's gears are falling from the sky! Read the clue and catch the right gear before it hits the ground.",
    ),
    icon: "⚙️",
    chapterLabel: t("games.gotchaGears.title", {
      defaultValue: "Gotcha Gears",
    }),
    themeColor: "amber",
    tips: pickLocale(
      {
        es: [
          "Lee bien la pista.",
          "Toca el engranaje correcto.",
          "¡Acierta varias veces seguidas para ganar más puntos!",
        ],
        en: [
          "Read the clue carefully",
          "Tap the correct gear",
          "Streaks earn bonus points!",
        ],
      },
      [
        "Read the clue carefully",
        "Tap the correct gear",
        "Streaks earn bonus points!",
      ],
    ),
  };

  return (
    <GameShell
      remix={
        getGradeBand(gameConfig) === "k2" ? (
          <PracticeRemix kind="gear" />
        ) : undefined
      }
      gameKey="gotcha_gears_unity"
      title={t("games.gotchaGears.title", { defaultValue: "Gotcha Gears" })}
      briefing={
        getGradeBand(gameConfig) === "k2"
          ? {
              ...briefing,
              compact: true,
              story: t("earlyPlay.gear"),
              tips: [],
              controlInstructions: { buttons: [t("earlyPlay.gear")] },
            }
          : briefing
      }
      onComplete={onComplete!}
      useReportedAccuracy
      scoreDisplay="points"
    >
      {({ onFinish, reducedEffects }) => (
        <GotchaGearsCore
          reducedEffects={reducedEffects}
          config={gameConfig}
          onFinish={onFinish}
        />
      )}
    </GameShell>
  );
}
