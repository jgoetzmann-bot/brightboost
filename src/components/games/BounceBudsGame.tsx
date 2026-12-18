import { Experiment } from "./shared/Experiment";
import { motion as PlantMotion } from "framer-motion";
import {
  usePracticeRound,
  ANSWER_MS,
  RETRY_MS,
} from "./shared/usePracticeRound";
/**
 * Bounce & Buds — paddle-and-ball life-science game for K–2.
 *
 * Students control a Buddy paddle at the bottom and bounce a ball
 * into the correct answer gate at the top. Each round shows a
 * biology/nature clue and one gate per answer (three or four per band).
 *
 * Pre-launch = aiming state: the ball sits on the paddle and follows
 * it as the student positions. Launch happens when the player taps/clicks
 * anywhere in the playfield (or presses Space/Enter). Dragging to aim
 * does not launch — only a short tap does.
 *
 * Keyboard: ← → or A/D to aim, Space/Enter to launch
 * Mouse/Touch: drag to aim, tap anywhere in playfield to launch
 */
import { useState, useCallback, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { PracticeRemix, PracticeTools } from "./shared/PracticeTools";
import GameShell, { type GameResult } from "./shared/GameShell";
import { getGradeBand, BOUNCE_BUDS_ROUNDS } from "./gradeBandContent";
import "./shared/game-effects.css";
import { pickLocale, resolveText } from "@/utils/localizedContent";

// ═══════════════════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════════════════

// BounceRound type imported from gradeBandContent.ts

/**
 * Phase lifecycle per round:
 *   ready → waiting → active → resolved → transition → (next ready | complete)
 *
 *   ready      – brief "Get Ready!" flash (≈1 s)
 *   waiting    – clue & gates visible, ball on paddle, waiting for player input
 *   active     – ball bouncing, physics running
 *   resolved   – outcome shown, physics stopped
 *   transition – brief fade before next round
 *   complete   – game over, no further state changes
 */
type RoundPhase =
  | "ready"
  | "waiting"
  | "active"
  | "resolved"
  | "transition"
  | "complete";

// ═══════════════════════════════════════════════════════════════════════════
// Constants
// ═══════════════════════════════════════════════════════════════════════════

const FIELD_W = 600;
const FIELD_H = 480;
const BALL_R = 11;
const PADDLE_W = 120;
const PADDLE_H = 16;
const PADDLE_Y = FIELD_H - 40;
const GATE_H = 56;
const GATE_MARGIN = 32;

// ── Speed tuning (K–2 friendly) ──
const INITIAL_SPEED = 2.0; // px/frame — noticeably slower start
const SPEED_INCREMENT = 0.08; // gentle ramp per round
const MAX_BOUNCE_ANGLE = 0.8; // radians — softer paddle reflection
const MAX_LIVES = 5;
const ROUND_TIMEOUT_MS = 25_000;
const READY_FLASH_MS = 1_000; // "Get Ready!" overlay
const RESOLVE_DELAY_MS = 1_800;
const TRANSITION_DELAY_MS = 400;
const PADDLE_KB_SPEED = 8;
const DRAG_THRESHOLD = 12; // px — pointer travel below this = tap, above = drag

// Round data now loaded from gradeBandContent.ts based on config.gradeBand

// ═══════════════════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════════════════

function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}
export function shouldRenderBounceSparkles(reducedEffects: boolean) {
  return !reducedEffects;
}

/** One source of truth for painting, accessible aiming and collisions. */
export function gateRanges(count: number) {
  if (!count) return [];
  const gap = count > 3 ? 12 : 16;
  const width = (FIELD_W - 2 * GATE_MARGIN - (count - 1) * gap) / count;
  return Array.from({ length: count }, (_, i) => {
    const left = GATE_MARGIN + i * (width + gap);
    return { left, right: left + width };
  });
}

const GATE_STYLES = [
  {
    bg: "from-emerald-300 to-emerald-400",
    ring: "ring-emerald-500",
    text: "text-emerald-950",
  },
  { bg: "from-sky-300 to-sky-400", ring: "ring-sky-500", text: "text-sky-950" },
  {
    bg: "from-amber-300 to-amber-400",
    ring: "ring-amber-500",
    text: "text-amber-950",
  },
  {
    bg: "from-violet-200 to-violet-300",
    ring: "ring-violet-500",
    text: "text-violet-950",
  },
] as const;

// ═══════════════════════════════════════════════════════════════════════════
// Briefing (used by GameShell)
// ═══════════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════════
// BouncePlayfield — inner game component (rendered by GameShell)
// ═══════════════════════════════════════════════════════════════════════════

function BouncePlayfield({
  onFinish,
  config,
  reducedEffects,
}: {
  onFinish: (result: GameResult) => void;
  config?: any;
  reducedEffects: boolean;
}) {
  const { t } = useTranslation();
  const band = getGradeBand(config);
  const practice = usePracticeRound();
  const [discovered, setDiscovered] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const ROUNDS = BOUNCE_BUDS_ROUNDS[band];

  // ── DOM refs ──
  const wrapperRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const ballElRef = useRef<HTMLDivElement>(null);
  const paddleElRef = useRef<HTMLDivElement>(null);

  // ── Scaling (responsive) ──
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width ?? FIELD_W;
      setScale(Math.min(w / FIELD_W, 1));
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // ── Game state (React state for rendering) ──
  const [roundIndex, setRoundIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [phase, setPhase] = useState<RoundPhase>("ready");
  const [feedback, setFeedback] = useState<{
    text: string;
    correct: boolean;
  } | null>(null);
  const [gateLabels, setGateLabels] = useState<string[]>([]);
  const [hitGateIdx, setHitGateIdx] = useState<number | null>(null);
  const [sparkles, setSparkles] = useState<
    Array<{ id: number; x: number; y: number }>
  >([]);

  // ── Physics refs (mutated in RAF, never cause re-renders) ──
  const ball = useRef({
    x: FIELD_W / 2,
    y: PADDLE_Y - BALL_R - 2,
    vx: 0,
    vy: 0,
  });
  const paddleXRef = useRef((FIELD_W - PADDLE_W) / 2);
  const outcomeLock = useRef(false);
  const keysDown = useRef<Set<string>>(new Set());
  const rafId = useRef(0);
  const timerIds = useRef<ReturnType<typeof setTimeout>[]>([]);
  const sparkleCounter = useRef(0);
  const gateRoundRef = useRef(-1);
  const gateLabelsRef = useRef<string[]>([]);
  const finishedRef = useRef(false);
  const phaseRef = useRef<RoundPhase>("ready");
  // Pointer drag-vs-tap tracking
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const isDrag = useRef(false);

  // Keep phaseRef in sync so event handlers see the latest value
  phaseRef.current = phase;

  const currentRound = roundIndex < ROUNDS.length ? ROUNDS[roundIndex] : null;

  // ── Safe timer helpers ──
  function addTimer(fn: () => void, ms: number) {
    const id = setTimeout(fn, ms);
    timerIds.current.push(id);
    return id;
  }
  function clearAllTimers() {
    timerIds.current.forEach(clearTimeout);
    timerIds.current = [];
  }

  // ── Stop all physics & timers (called before completion and unmount) ──
  function haltEverything() {
    cancelAnimationFrame(rafId.current);
    clearAllTimers();
    outcomeLock.current = true;
  }

  // ── Direct DOM helpers ──
  function syncPaddle() {
    if (paddleElRef.current) {
      paddleElRef.current.style.transform = `translate(${paddleXRef.current}px, ${PADDLE_Y}px)`;
    }
  }
  function syncBall() {
    if (ballElRef.current) {
      ballElRef.current.style.transform = `translate(${ball.current.x - BALL_R}px, ${ball.current.y - BALL_R}px)`;
    }
  }
  /** During waiting phase, keep ball centered on paddle so aiming is real. */
  function snapBallToPaddle() {
    ball.current.x = paddleXRef.current + PADDLE_W / 2;
    ball.current.y = PADDLE_Y - BALL_R - 4;
    syncBall();
  }

  // ── Launch the ball (explicit action: Space/Enter key or Launch button) ──
  function launchBall(gate?: number) {
    if (phaseRef.current !== "waiting" || finishedRef.current) return;

    // Picture choices aim at the exact centre and use normal collision feedback.
    phaseRef.current = "active";
    if (gate !== undefined) {
      const target = gateRanges(gateLabelsRef.current.length)[gate];
      paddleXRef.current = (target.left + target.right - PADDLE_W) / 2;
      syncPaddle();
      snapBallToPaddle();
    }
    ball.current.x = paddleXRef.current + PADDLE_W / 2;
    ball.current.y = PADDLE_Y - BALL_R - 4;

    outcomeLock.current = false;
    const speed = INITIAL_SPEED + roundIndex * SPEED_INCREMENT;
    const angle = gate !== undefined ? 0 : (Math.random() - 0.5) * 0.6; // gentle initial angle
    ball.current.vx = Math.sin(angle) * speed;
    ball.current.vy = -Math.cos(angle) * speed;
    setPhase("active");

    // Round timeout
    addTimer(() => {
      if (!outcomeLock.current) {
        resolveRef.current(
          false,
          "Time\u2019s up! Let\u2019s try the next one.",
        );
      }
    }, ROUND_TIMEOUT_MS);
  }

  const launchRef = useRef(launchBall);
  launchRef.current = launchBall;

  // ── Resolve a round outcome ──
  function resolveRound(correct: boolean, message: string) {
    if (outcomeLock.current || finishedRef.current) return;
    outcomeLock.current = true;
    if (correct && ROUNDS[roundIndex].showWaterPath) setDiscovered(true);
    cancelAnimationFrame(rafId.current);
    clearAllTimers();

    // Stop the ball immediately
    ball.current.vx = 0;
    ball.current.vy = 0;

    const newScore = correct ? score + 1 : score;
    const miss = band === "k2" && !correct ? practice.miss() : null;
    const newLives = correct || miss ? lives : lives - 1;
    if (miss === "retry") message = t("games.practice.retry");
    if (miss === "reveal")
      message = t("games.practice.answer", {
        answer: resolveText(t, ROUNDS[roundIndex].correctLabel),
      });
    const newStreak = correct ? streak + 1 : 0;
    const newMaxStreak = Math.max(maxStreak, correct ? streak + 1 : 0);

    setScore(newScore);
    setLives(newLives);
    setStreak(newStreak);
    setMaxStreak(newMaxStreak);
    setPhase("resolved");
    setFeedback({ text: message, correct });

    if (correct && shouldRenderBounceSparkles(reducedEffects)) {
      const bx = ball.current.x;
      const by = ball.current.y;
      const sp = Array.from({ length: 8 }, () => ({
        id: sparkleCounter.current++,
        x: bx + (Math.random() - 0.5) * 80,
        y: by + (Math.random() - 0.5) * 50,
      }));
      setSparkles(sp);
      addTimer(() => setSparkles([]), 900);
    }

    // Transition → next round or game over
    addTimer(
      () => {
        if (finishedRef.current) return;
        setPhase("transition");

        addTimer(() => {
          if (finishedRef.current) return;

          if (miss === "retry") {
            setAttempt((n) => n + 1);
            setPhase("ready");
            return;
          }
          practice.reset();
          const next = roundIndex + 1;
          if (next >= ROUNDS.length || newLives <= 0) {
            // ── Game complete ──
            finishedRef.current = true;
            haltEverything();
            setPhase("complete");
            onFinish({
              gameKey: "buddy_garden_sort",
              score: newScore,
              total: ROUNDS.length,
              streakMax: newMaxStreak,
              roundsCompleted: Math.min(next, ROUNDS.length),
            });
          } else {
            setRoundIndex(next);
            setPhase("ready");
          }
        }, TRANSITION_DELAY_MS);
      },
      miss === "reveal"
        ? ANSWER_MS
        : miss === "retry"
          ? RETRY_MS
          : RESOLVE_DELAY_MS,
    );
  }

  const resolveRef = useRef(resolveRound);
  resolveRef.current = resolveRound;

  // ── Round setup (runs when roundIndex changes) ──
  useEffect(() => {
    if (roundIndex >= ROUNDS.length || finishedRef.current) return;

    const r = ROUNDS[roundIndex];
    const labels =
      gateRoundRef.current === roundIndex
        ? gateLabelsRef.current
        : shuffleArray([
            resolveText(t, r.correctLabel),
            ...pickLocale(r.distractors, r.distractors.en),
          ]);
    gateRoundRef.current = roundIndex;
    gateLabelsRef.current = labels;
    setGateLabels(labels);
    setHitGateIdx(null);
    setFeedback(null);
    outcomeLock.current = true; // prevent stale collisions during ready/waiting

    // Position ball on paddle center
    ball.current = {
      x: FIELD_W / 2,
      y: PADDLE_Y - BALL_R - 4,
      vx: 0,
      vy: 0,
    };
    paddleXRef.current = (FIELD_W - PADDLE_W) / 2;
    syncBall();
    syncPaddle();

    // Phase 1: brief "Get Ready!" flash
    // Phase 2: "waiting" — ball on paddle, player reads clue
    const readyTimer = addTimer(() => {
      if (finishedRef.current) return;
      setPhase("waiting");
      // Both bands can read or aim without losing a life while idle.
    }, READY_FLASH_MS);

    return () => clearTimeout(readyTimer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundIndex, attempt]);

  // ── Main physics loop (active phase only) ──
  useEffect(() => {
    if (phase !== "active") return;

    const ranges = gateRanges(gateLabelsRef.current.length);

    const loop = () => {
      if (finishedRef.current) return;

      const b = ball.current;
      const px = paddleXRef.current;

      // Keyboard input
      const k = keysDown.current;
      if (k.has("ArrowLeft") || k.has("a") || k.has("A")) {
        paddleXRef.current = Math.max(0, px - PADDLE_KB_SPEED);
      }
      if (k.has("ArrowRight") || k.has("d") || k.has("D")) {
        paddleXRef.current = Math.min(FIELD_W - PADDLE_W, px + PADDLE_KB_SPEED);
      }

      // Move ball
      b.x += b.vx;
      b.y += b.vy;

      // Wall bounces (left / right) — clamp angle to prevent near-horizontal chaos
      if (b.x - BALL_R <= 0) {
        b.x = BALL_R;
        b.vx = Math.abs(b.vx);
        clampBallAngle(b);
      } else if (b.x + BALL_R >= FIELD_W) {
        b.x = FIELD_W - BALL_R;
        b.vx = -Math.abs(b.vx);
        clampBallAngle(b);
      }

      // Gate / top-wall collision (ball moving upward)
      if (b.y - BALL_R <= GATE_H && b.vy < 0 && !outcomeLock.current) {
        let hitGate = -1;
        for (let i = 0; i < ranges.length; i++) {
          if (b.x >= ranges[i].left && b.x <= ranges[i].right) {
            hitGate = i;
            break;
          }
        }

        if (hitGate >= 0) {
          const label = gateLabelsRef.current[hitGate];
          const round = ROUNDS[roundIndex];
          const isCorrect = label === resolveText(t, round?.correctLabel);
          b.vx = 0;
          b.vy = 0;
          setHitGateIdx(hitGate);

          if (isCorrect) {
            resolveRef.current(true, t("earlyPlay.good", { word: label }));
          } else {
            resolveRef.current(
              false,
              t("games.practice.answer", {
                answer: resolveText(t, round.correctLabel),
              }),
            );
          }
        } else {
          // Hit gate divider or side margin — bounce back down
          b.y = GATE_H + BALL_R + 1;
          b.vy = Math.abs(b.vy);
          clampBallAngle(b);
        }
      }

      // Paddle collision — softer reflection
      if (
        b.vy > 0 &&
        b.y + BALL_R >= PADDLE_Y &&
        b.y - BALL_R <= PADDLE_Y + PADDLE_H &&
        b.x + BALL_R >= paddleXRef.current &&
        b.x - BALL_R <= paddleXRef.current + PADDLE_W
      ) {
        b.y = PADDLE_Y - BALL_R;
        const hitPos = (b.x - paddleXRef.current) / PADDLE_W; // 0..1
        const angle = (hitPos - 0.5) * MAX_BOUNCE_ANGLE;
        const speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
        b.vx = Math.sin(angle) * speed;
        b.vy = -Math.cos(angle) * speed;
      }

      // Out-of-bounds (ball fell past paddle — gentle miss)
      if (b.y - BALL_R > FIELD_H && !outcomeLock.current) {
        resolveRef.current(false, "The ball got away! Try the next one.");
      }

      // Update DOM
      syncBall();
      syncPaddle();

      rafId.current = requestAnimationFrame(loop);
    };

    rafId.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, roundIndex]);

  // ── Paddle movement for non-active phases (keyboard still responsive) ──
  useEffect(() => {
    if (phase === "active" || phase === "complete") return;
    let id: number;
    const loop = () => {
      const k = keysDown.current;
      let moved = false;
      if (k.has("ArrowLeft") || k.has("a") || k.has("A")) {
        paddleXRef.current = Math.max(0, paddleXRef.current - PADDLE_KB_SPEED);
        moved = true;
      }
      if (k.has("ArrowRight") || k.has("d") || k.has("D")) {
        paddleXRef.current = Math.min(
          FIELD_W - PADDLE_W,
          paddleXRef.current + PADDLE_KB_SPEED,
        );
        moved = true;
      }
      if (moved) {
        syncPaddle();
        // Ball tracks paddle during aiming phase
        if (phaseRef.current === "waiting") snapBallToPaddle();
      }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // ── Global keyboard listeners ──
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof Element &&
        e.target.closest("button, input, select, textarea, a, summary")
      )
        return;
      // Movement keys — aim only, never launch
      if (["ArrowLeft", "ArrowRight", "a", "d", "A", "D"].includes(e.key)) {
        e.preventDefault();
        keysDown.current.add(e.key);
      }
      // Explicit launch keys
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (phaseRef.current === "waiting") {
          launchRef.current();
        }
      }
    };
    const onUp = (e: KeyboardEvent) => keysDown.current.delete(e.key);
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, []);

  // ── Pointer input (mouse + touch) — drag = aim, tap = launch ──

  /** Map a pointer event to paddle-space X and move paddle + docked ball. */
  const aimToPointer = useCallback((e: React.PointerEvent) => {
    const el = fieldRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const localX = ((e.clientX - rect.left) / rect.width) * FIELD_W;
    paddleXRef.current = clamp(localX - PADDLE_W / 2, 0, FIELD_W - PADDLE_W);
    syncPaddle();
    if (phaseRef.current === "waiting") snapBallToPaddle();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    fieldRef.current?.setPointerCapture(e.pointerId);
    pointerStart.current = { x: e.clientX, y: e.clientY };
    isDrag.current = false;
    aimToPointer(e);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    aimToPointer(e);
    // Check if movement exceeds drag threshold
    if (pointerStart.current && !isDrag.current) {
      const dx = e.clientX - pointerStart.current.x;
      const dy = e.clientY - pointerStart.current.y;
      if (dx * dx + dy * dy > DRAG_THRESHOLD * DRAG_THRESHOLD) {
        isDrag.current = true;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePointerUp = useCallback((_e: React.PointerEvent) => {
    // Tap (not drag) during waiting → launch
    if (phaseRef.current === "waiting" && !isDrag.current) {
      launchRef.current();
    }
    pointerStart.current = null;
    isDrag.current = false;
  }, []);

  // ── Cleanup on unmount ──
  useEffect(
    () => () => {
      haltEverything();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // ── Render ──

  const ranges = gateRanges(gateLabels.length);

  return (
    <div className="space-y-3">
      {/* ── Clue Banner ── */}
      {currentRound && phase !== "complete" && (
        <div className="rounded-2xl bg-gradient-to-r from-emerald-50 to-lime-50 border border-emerald-200 p-4 text-center shadow-sm">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">
            {t("earlyPlay.round", { n: roundIndex + 1, total: ROUNDS.length })}
          </p>
          <p className="mt-1 text-xl font-extrabold text-slate-900 md:text-2xl leading-snug">
            {resolveText(t, currentRound.clueText)}
          </p>
        </div>
      )}

      {/* ── HUD ── */}
      {phase !== "complete" && (
        <div className="flex items-center justify-between rounded-xl bg-white/80 border px-4 py-2 text-sm font-bold shadow-sm">
          {band !== "k2" && (
            <div
              className="flex items-center gap-0.5 text-lg"
              aria-label={t("games.bounceBuds.livesRemaining", {
                count: lives,
                defaultValue: "♥ × {{count}}",
              })}
            >
              {Array.from({ length: MAX_LIVES }, (_, i) => (
                <span
                  key={i}
                  className={`transition-all duration-300 ${
                    i < lives
                      ? "text-red-500 scale-100"
                      : "text-gray-300 scale-75"
                  }`}
                >
                  {i < lives ? "\u2665" : "\u2661"}
                </span>
              ))}
            </div>
          )}
          <div className="text-emerald-700 tabular-nums">
            {t("earlyPlay.score")}: {score}/{ROUNDS.length}
          </div>
          {streak >= 2 && (
            <div
              className={`${reducedEffects ? "" : "streak-fire"} text-amber-600 tabular-nums`}
            >
              {streak}x combo
            </div>
          )}
        </div>
      )}

      {currentRound && phase !== "complete" && (
        <>
          <PracticeTools
            text={[resolveText(t, currentRound.clueText), ...gateLabels].join(
              ". ",
            )}
          />
          <div
            className="bb-picks bb-buds"
            style={
              gateLabels.length === 4
                ? { gridTemplateColumns: "repeat(2,minmax(0,1fr))" }
                : undefined
            }
          >
            {gateLabels.map((label, index) => {
              const authored = [
                resolveText(t, currentRound.correctLabel),
                ...pickLocale(
                  currentRound.distractors,
                  currentRound.distractors.en,
                ),
              ];
              return (
                <button
                  type="button"
                  key={index}
                  disabled={phase !== "waiting"}
                  onClick={() => launchBall(index)}
                >
                  <span aria-hidden="true">
                    {currentRound.pictures?.[authored.indexOf(label)] ??
                      index + 1}
                  </span>
                  {label}
                </button>
              );
            })}
          </div>
          <div className="bb-track" aria-hidden="true">
            {ROUNDS.map((_, i) => (
              <span key={i} className="text-xl">
                {i < score ? "🌻" : "🌱"}
              </span>
            ))}
          </div>
        </>
      )}
      {/* ── Playfield (responsive wrapper) ── */}
      <div
        ref={wrapperRef}
        className="mx-auto select-none"
        style={{ maxWidth: FIELD_W }}
      >
        <div
          className="relative overflow-hidden rounded-2xl border-2 border-emerald-300 shadow-lg"
          style={{ height: FIELD_H * scale }}
        >
          <div
            ref={fieldRef}
            className="absolute top-0 left-0 bg-gradient-to-b from-sky-200 via-sky-100 to-lime-100"
            style={{
              width: FIELD_W,
              height: FIELD_H,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
              touchAction: "none",
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
          >
            {/* Decorative grass strip */}
            <div className="absolute bottom-0 left-0 right-0 h-6 bg-gradient-to-t from-emerald-300/40 to-transparent" />

            {/* ── Gates ── */}
            {gateLabels.map((label, i) => {
              const isHit = hitGateIdx === i;
              const isCorrect = isHit && feedback?.correct;
              const isWrong = isHit && feedback && !feedback.correct;
              const gs = GATE_STYLES[i % GATE_STYLES.length];
              return (
                <div
                  key={`gate-${roundIndex}-${i}`}
                  className={`absolute top-0 flex items-center justify-center rounded-b-2xl ring-2
                    font-extrabold text-base md:text-lg transition-all duration-200
                    ${isCorrect ? "bg-gradient-to-b from-green-300 to-green-400 ring-green-500 scale-105 shadow-lg shadow-green-300/50" : ""}
                    ${isWrong ? "bg-gradient-to-b from-red-200 to-red-300 ring-red-400 shake" : ""}
                    ${!isHit ? `bg-gradient-to-b ${gs.bg} ${gs.ring}` : ""}
                    ${gs.text}
                  `}
                  style={{
                    left: ranges[i].left,
                    width: ranges[i].right - ranges[i].left,
                    height: GATE_H,
                  }}
                >
                  <span className="px-2 text-center leading-tight drop-shadow-sm">
                    {band === "k2" ? label : i + 1}
                  </span>
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-10 h-1.5 rounded-full bg-white/40" />
                </div>
              );
            })}

            {/* ── Ball ── */}
            <div
              ref={ballElRef}
              className={`absolute rounded-full shadow-md transition-opacity duration-200
                ${phase === "transition" || phase === "complete" ? "opacity-0" : "opacity-100"}`}
              style={{
                width: BALL_R * 2,
                height: BALL_R * 2,
                background:
                  "radial-gradient(circle at 35% 35%, #a3e635, #16a34a)",
                border: "2px solid #15803d",
                transform: `translate(${FIELD_W / 2 - BALL_R}px, ${PADDLE_Y - BALL_R - 4}px)`,
              }}
            >
              <div className="absolute inset-0 flex items-center justify-center text-[10px] leading-none select-none">
                🌱
              </div>
            </div>

            {/* ── Paddle ── */}
            <div
              ref={paddleElRef}
              className="absolute rounded-full shadow-lg"
              style={{
                width: PADDLE_W,
                height: PADDLE_H,
                background: "linear-gradient(to right, #22c55e, #84cc16)",
                border: "2px solid #15803d",
                transform: `translate(${(FIELD_W - PADDLE_W) / 2}px, ${PADDLE_Y}px)`,
              }}
            >
              <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-white drop-shadow select-none">
                🍃 Buddy
              </div>
            </div>

            {/* ── Sparkles ── */}
            {shouldRenderBounceSparkles(reducedEffects) &&
              sparkles.map((s) => (
                <div
                  key={s.id}
                  className="absolute w-3 h-3 rounded-full bg-yellow-300 hit-burst pointer-events-none"
                  style={{ left: s.x, top: s.y }}
                />
              ))}

            {/* ── Ready overlay ── */}
            {phase === "ready" && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="bounce-in rounded-2xl bg-white/90 px-8 py-4 shadow-xl border border-emerald-200">
                  <p className="text-2xl font-extrabold text-emerald-700">
                    {t("earlyPlay.ready")}
                  </p>
                </div>
              </div>
            )}

            {/* ── Waiting overlay — aim then tap anywhere to launch ── */}
            {phase === "waiting" && (
              <div className="absolute inset-0 flex items-end justify-center pb-16 pointer-events-none">
                <p className="slide-up-fade text-sm font-bold text-emerald-800 bg-white/80 px-4 py-1.5 rounded-full shadow">
                  {t("earlyPlay.aim")}
                </p>
              </div>
            )}

            {/* ── Feedback overlay ── */}
            {feedback && phase === "resolved" && (
              <div
                className="absolute inset-x-0 flex justify-center pointer-events-none"
                style={{ bottom: 80 }}
              >
                <div
                  role="status"
                  className={`bounce-in rounded-2xl px-6 py-3 text-lg font-bold shadow-xl max-w-[90%] text-center
                    ${
                      feedback.correct
                        ? "bg-emerald-500 text-white"
                        : "bg-white text-red-700 border-2 border-red-300"
                    }`}
                >
                  {feedback.text}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {discovered && phase !== "active" && (
        <Experiment title={t("vault.plant")}>
          <PlantLab reduced={reducedEffects} upper={band === "g3_5"} />
        </Experiment>
      )}
      {/* ── Controls hint ── */}
      {phase !== "complete" && (
        <p className="text-center text-xs text-slate-400">
          {band === "k2" ? t("earlyPlay.grow") : t("games.bounceBuds.controls")}
        </p>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Angle clamping — prevent near-horizontal chaos after wall bounces
// ═══════════════════════════════════════════════════════════════════════════

/** Ensure ball always has meaningful vertical speed (avoids endless horizontal bouncing). */
function clampBallAngle(b: { vx: number; vy: number }) {
  const speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
  if (speed === 0) return;
  const angle = Math.atan2(b.vx, -b.vy); // angle from vertical-up
  const maxAngle = 1.1; // ~63 degrees from vertical
  if (Math.abs(angle) > maxAngle) {
    const clamped = Math.sign(angle) * maxAngle;
    const dir = b.vy < 0 ? -1 : 1; // preserve vertical direction
    b.vx = Math.sin(clamped) * speed;
    b.vy = dir * Math.cos(clamped) * speed * (dir < 0 ? 1 : -1);
    // Ensure vertical direction didn't flip
    if (dir < 0) b.vy = -Math.abs(Math.cos(clamped) * speed);
    else b.vy = Math.abs(Math.cos(clamped) * speed);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// Main Export
// ═══════════════════════════════════════════════════════════════════════════

export default function BounceBudsGame({
  config,
  onComplete,
}: {
  config?: any;
  onComplete?: (result: GameResult) => void;
}) {
  const { t, i18n } = useTranslation();
  const title = t("earlyPlay.gardenName");
  const early = getGradeBand(config) === "k2";
  const controls = t(early ? "earlyPlay.grow" : "games.bounceBuds.controls");

  return (
    <GameShell
      remix={
        getGradeBand(config) === "k2" ? (
          <PracticeRemix kind="bounce" />
        ) : undefined
      }
      gameKey="buddy_garden_sort"
      title={title}
      briefing={{
        title,
        icon: "🌿",
        themeColor: "emerald",
        chapterLabel: t(
          early ? "earlyPlay.garden" : "games.bounceBuds.chapter",
        ),
        story: t(early ? "earlyPlay.bounce" : "games.bounceBuds.story"),
        compact: true,
        tips: [],
        controlInstructions: { buttons: [controls] },
      }}
      onComplete={onComplete ?? (() => {})}
    >
      {({ onFinish, reducedEffects }) => (
        <BouncePlayfield
          key={i18n.language}
          onFinish={onFinish}
          config={config}
          reducedEffects={reducedEffects}
        />
      )}
    </GameShell>
  );
}

function PlantLab({ reduced, upper }: { reduced: boolean; upper: boolean }) {
  const { t } = useTranslation();
  const [[from, at], setRoute] = useState([0, 0]);
  const path = [
    [101, 118],
    [150, 103],
    [150, 85],
    [150, 56],
    [209, 24],
  ];
  const stops = [0, 2, 4];
  const trip = path.slice(
    stops[Math.min(from, at)],
    stops[Math.max(from, at)] + 1,
  );
  if (from > at) trip.reverse();
  const axis = (index: number) =>
    reduced || trip.length === 1
      ? path[stops[at]][index]
      : trip.map((p) => p[index]);
  const steps = ["root", "stem", "leaf"];
  return (
    <>
      <svg viewBox="0 0 300 140" aria-hidden="true">
        <rect width="300" height="140" rx="14" fill="#d5f7f5" />
        <path d="M0 103 Q100 95 180 102T300 99V140H0Z" fill="#b67949" />
        <path
          d="M150 103 Q99 110 94 131 M150 100L151 130 M150 103 Q194 110 211 126"
          fill="none"
          stroke="#ffdc97"
          strokeWidth="6"
        />
        <path d="M150 105 V35" stroke="#127758" strokeWidth="12" />
        <path
          d="M150 77Q94 79 77 29Q144 27 150 77 M150 56Q154 6 231 13Q212 68 150 56"
          fill="#209958"
        />
        <path
          d={"M" + path.map((p) => p.join(" ")).join("L")}
          stroke="#d0fbff"
          strokeWidth="3"
          strokeDasharray="5 3"
          fill="none"
        />
        <PlantMotion.circle
          initial={false}
          animate={{ cx: axis(0), cy: axis(1) }}
          transition={{ duration: reduced ? 0 : 0.4 }}
          r={9}
          stroke="white"
          strokeWidth={3}
          fill="#005ed3"
        />
      </svg>
      {steps.map((key, i) => (
        <button
          type="button"
          key={key}
          onClick={() => setRoute([at, i])}
          aria-pressed={at === i}
        >
          {i + 1} · {t("vault." + key)}
        </button>
      ))}
      {upper && <p>{t("vault.xylem")}</p>}
    </>
  );
}
