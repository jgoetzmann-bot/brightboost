import { Experiment } from "./shared/Experiment";
import InstructionReadAloud from "../activities/InstructionReadAloud";
import {
  ANSWER_MS,
  RETRY_MS,
  usePracticeRound,
} from "./shared/usePracticeRound";
/**
 * Rhyme & Ride — lane-based reflex / rhythm game (flagship redesign).
 *
 * Rhymo rides through three themed worlds. Word cards scroll across
 * three lanes toward a hit-zone. The student taps the lane that holds
 * the correct rhyme before it passes. Combos, showdown rounds, and
 * a star-rated mastery card make it feel like a real arcade game while
 * staying K-2 friendly.
 *
 * Keyboard: 1 / 2 / 3  or  A / S / D
 * Touch:    tap the lane
 * Accessibility: reduced-motion mode, non-color cues, large targets
 */
import { useState, useCallback, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { PracticeRemix, PracticeTools } from "./shared/PracticeTools";
import GameShell, { GameResult, MissionBriefing } from "./shared/GameShell";
import { cn } from "@/lib/utils";
import { pickLocale } from "@/utils/localizedContent";
import {
  getGradeBand,
  RHYME_FAMILIES,
  type GradeBand,
} from "./gradeBandContent";
import "./shared/game-effects.css";

// ═══════════════════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════════════════

interface RhymeFamily {
  id: string;
  pattern: string; // e.g. "-at"
  color: string; // tailwind bg class
  icon: string; // non-color cue
  words: string[]; // pool of correct rhymes
  distractors: string[]; // common non-rhyming words
}

interface World {
  id: string;
  names: Record<string, string>;
  theme: string; // tailwind gradient stem
  icon: string;
  families: RhymeFamily[];
}

interface LaneCard {
  id: string;
  word: string;
  lane: 0 | 1 | 2;
  correct: boolean;
  familyColor: string;
  familyIcon: string;
  y: number; // 0 = top, progresses toward HIT_ZONE_Y
  state: "falling" | "hit" | "missed" | "wrong";
}

type Phase =
  | "playing"
  | "feedback"
  | "showdown"
  | "showdownFeedback"
  | "worldTransition"
  | "gameOver";

// ═══════════════════════════════════════════════════════════════════════════
// Content — three themed worlds with rhyme families
// ═══════════════════════════════════════════════════════════════════════════

const WORLDS: World[] = [
  {
    id: "ai-alley",
    names: {
      en: "AI Alley",
      es: "Callejón de IA",
      vi: "Ngõ AI",
      "zh-CN": "AI小巷",
    },
    theme: "from-blue-600 via-indigo-600 to-blue-700",
    icon: "🤖",
    families: [
      {
        id: "at",
        pattern: "-at",
        color: "bg-blue-400",
        icon: "🐱",
        words: ["hat", "bat", "mat", "rat", "sat", "flat"],
        distractors: ["dog", "sun", "big", "run", "top", "lip"],
      },
      {
        id: "an",
        pattern: "-an",
        color: "bg-cyan-400",
        icon: "🚐",
        words: ["can", "fan", "man", "pan", "ran", "van"],
        distractors: ["cup", "red", "hop", "wet", "dig", "pot"],
      },
      {
        id: "ig",
        pattern: "-ig",
        color: "bg-sky-400",
        icon: "🐷",
        words: ["big", "dig", "fig", "pig", "wig", "jig"],
        distractors: ["hat", "log", "sun", "net", "hug", "top"],
      },
    ],
  },
  {
    id: "quantum-canyon",
    names: {
      en: "Quantum Canyon",
      es: "Cañón Cuántico",
      vi: "Hẻm Lượng Tử",
      "zh-CN": "量子峡谷",
    },
    theme: "from-purple-600 via-violet-600 to-purple-700",
    icon: "🔮",
    families: [
      {
        id: "op",
        pattern: "-op",
        color: "bg-purple-400",
        icon: "🐰",
        words: ["hop", "mop", "pop", "top", "cop", "stop"],
        distractors: ["bat", "wig", "fun", "bed", "lip", "van"],
      },
      {
        id: "ug",
        pattern: "-ug",
        color: "bg-fuchsia-400",
        icon: "🐛",
        words: ["bug", "hug", "mug", "rug", "tug", "dug"],
        distractors: ["hat", "pen", "sit", "map", "fog", "jet"],
      },
      {
        id: "ip",
        pattern: "-ip",
        color: "bg-pink-400",
        icon: "🚢",
        words: ["dip", "hip", "lip", "rip", "sip", "tip", "zip"],
        distractors: ["cat", "log", "bun", "wet", "cot", "van"],
      },
    ],
  },
  {
    id: "bio-garden",
    names: {
      en: "Bio Garden",
      es: "Jardín Bio",
      vi: "Vườn Sinh Học",
      "zh-CN": "生物花园",
    },
    theme: "from-green-600 via-emerald-600 to-green-700",
    icon: "🌿",
    families: [
      {
        id: "un",
        pattern: "-un",
        color: "bg-green-400",
        icon: "☀️",
        words: ["bun", "fun", "run", "sun", "pun", "spun"],
        distractors: ["hat", "log", "dip", "mop", "wig", "bed"],
      },
      {
        id: "et",
        pattern: "-et",
        color: "bg-teal-400",
        icon: "🐕",
        words: ["bet", "get", "jet", "net", "pet", "set", "vet", "wet"],
        distractors: ["hug", "pop", "fan", "dig", "cot", "lip"],
      },
      {
        id: "ot",
        pattern: "-ot",
        color: "bg-lime-400",
        icon: "🍲",
        words: ["cot", "dot", "got", "hot", "lot", "not", "pot"],
        distractors: ["bug", "hat", "pen", "sip", "run", "big"],
      },
    ],
  },
];

// ── Grade 3-5 worlds ────────────────────────────────────────────────────
// Same three world shells, but the families come from the banded word
// data in gradeBandContent (suffix/ending patterns instead of CVC rimes).

const G35_PRESENTATION: Record<
  string,
  { id: string; color: string; icon: string }
> = {
  "-tion": { id: "tion", color: "bg-blue-400", icon: "🛰️" },
  "-ment": { id: "ment", color: "bg-cyan-400", icon: "⚙️" },
  "-ight": { id: "ight", color: "bg-purple-400", icon: "💡" },
  "-ound": { id: "ound", color: "bg-fuchsia-400", icon: "🔊" },
  "-ence": { id: "ence", color: "bg-green-400", icon: "🧪" },
  "-ain": { id: "ain", color: "bg-teal-400", icon: "🌧️" },
};

function g35Family(pattern: string): RhymeFamily {
  const data = RHYME_FAMILIES.g3_5.find((f) => f.pattern === pattern);
  const look = G35_PRESENTATION[pattern];
  if (!data || !look) {
    throw new Error(`Missing g3_5 rhyme family for pattern "${pattern}"`);
  }
  return { ...look, pattern, words: data.words, distractors: data.distractors };
}

const G35_WORLDS: World[] = [
  {
    id: "ai-alley",
    names: {
      en: "AI Alley",
      es: "Callejón de IA",
      vi: "Ngõ AI",
      "zh-CN": "AI小巷",
    },
    theme: "from-blue-600 via-indigo-600 to-blue-700",
    icon: "🤖",
    families: [g35Family("-tion"), g35Family("-ment")],
  },
  {
    id: "quantum-canyon",
    names: {
      en: "Quantum Canyon",
      es: "Cañón Cuántico",
      vi: "Hẻm Lượng Tử",
      "zh-CN": "量子峡谷",
    },
    theme: "from-purple-600 via-violet-600 to-purple-700",
    icon: "🔮",
    families: [g35Family("-ight"), g35Family("-ound")],
  },
  {
    id: "bio-garden",
    names: {
      en: "Bio Garden",
      es: "Jardín Bio",
      vi: "Vườn Sinh Học",
      "zh-CN": "生物花园",
    },
    theme: "from-green-600 via-emerald-600 to-green-700",
    icon: "🌿",
    families: [g35Family("-ence"), g35Family("-ain")],
  },
];

// Author rhyming sets in the target language. Translating individual English
// answer words would silently change which pairs share their ending sound.
const spanishFamilies = [
  ["ato", "gato pato rato zapato plato trato", "luz pez sol pan flor tren"],
  ["asa", "casa masa pasa brasa", "gato pan pez sala miel oso"],
  ["ón", "balón león ratón botón jabón melón", "flor pelo red sol pie mar"],
  [
    "ana",
    "rana lana campana manzana ventana hermana",
    "pan rosa pera luz sol nube",
  ],
  ["ero", "velero bombero florero sombrero", "nube mano pan árbol flor sol"],
  ["ito", "osito patito gatito pollito", "lago flor red pan mesa oso"],
  ["una", "luna cuna tuna laguna", "pez pan pato mar rosa mano"],
  ["illo", "grillo anillo castillo martillo", "sol pan hoja gato rosa mar"],
  ["ado", "dado helado lado candado", "pan pez miel sol rana tren"],
];
const SPANISH_WORLDS = WORLDS.map((w, i) => ({
  ...w,
  families: w.families.map((f, j) => {
    const [id, words, distractors] = spanishFamilies[i * 3 + j];
    return {
      ...f,
      id,
      pattern: "-" + id,
      words: words.split(" "),
      distractors: distractors.split(" "),
    };
  }),
}));

export function getWorldsForBand(band: GradeBand, language = "en"): World[] {
  if (band === "g3_5") return G35_WORLDS;
  return language.startsWith("es") ? SPANISH_WORLDS : WORLDS;
}

const ROUNDS_PER_WORLD = 6;
const SHOWDOWN_EVERY = 5; // bonus showdown round after N correct
const SHOWDOWN_CARDS = 5; // rapid-fire cards in showdown
const HIT_ZONE_TOP = 300; // px — top of hit zone
const HIT_ZONE_BOTTOM = 380; // px — bottom of hit zone
const FIELD_HEIGHT = 420;
const CARD_HEIGHT = 64; // taller cards for readability
const BASE_SPEED = 1.1; // px per animation frame — slower for K-2
const SPEED_RAMP = 0.06; // gentler increase per world
const SHOWDOWN_SPEED_MULT = 1.2; // less aggressive showdown speedup

const LANE_LABELS = ["1", "2", "3"];
const LANE_KEYS_NUM = ["1", "2", "3"];
const LANE_KEYS_ALPHA = ["a", "s", "d"];

// ═══════════════════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════════════════

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickN<T>(arr: T[], n: number): T[] {
  const copy = [...arr];
  const out: T[] = [];
  for (let i = 0; i < n && copy.length > 0; i++) {
    const idx = Math.floor(Math.random() * copy.length);
    out.push(copy.splice(idx, 1)[0]);
  }
  return out;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ═══════════════════════════════════════════════════════════════════════════
// Lane / card display
// ═══════════════════════════════════════════════════════════════════════════

const LANE_BG = ["bg-blue-50/70", "bg-purple-50/70", "bg-green-50/70"];
const LANE_BORDER = [
  "border-blue-200",
  "border-purple-200",
  "border-green-200",
];

function LaneField({
  cards,
  onLaneTap,
  worldTheme,
  reducedMotion,
  combo,
}: {
  cards: LaneCard[];
  onLaneTap: (lane: 0 | 1 | 2) => void;
  worldTheme: string;
  reducedMotion: boolean;
  combo: number;
}) {
  return (
    <div className="relative mx-auto select-none" style={{ maxWidth: 480 }}>
      {/* World backdrop */}
      <div
        className={`absolute inset-0 rounded-2xl bg-gradient-to-b ${worldTheme} opacity-10 pointer-events-none`}
      />

      {/* Lanes container */}
      <div
        className="relative grid grid-cols-3 gap-2 rounded-2xl border-2 border-white/40 overflow-hidden shadow-xl"
        style={{ height: FIELD_HEIGHT }}
      >
        {[0, 1, 2].map((lane) => (
          <button
            key={lane}
            className={cn(
              "relative flex flex-col items-center justify-end pb-2",
              LANE_BG[lane],
              "border-r last:border-r-0",
              LANE_BORDER[lane],
              "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-yellow-400",
              "transition-colors active:bg-yellow-100/50",
            )}
            style={{ height: FIELD_HEIGHT }}
            onClick={() => onLaneTap(lane as 0 | 1 | 2)}
            aria-label={`Lane ${lane + 1}`}
          >
            {/* Hit zone marker */}
            <div
              className="absolute left-0 right-0 border-t-2 border-dashed border-yellow-400/60 pointer-events-none"
              style={{ top: HIT_ZONE_TOP }}
            />
            <div
              className="absolute left-0 right-0 bg-yellow-300/15 pointer-events-none"
              style={{
                top: HIT_ZONE_TOP,
                height: HIT_ZONE_BOTTOM - HIT_ZONE_TOP,
              }}
            />

            {/* Lane label */}
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              {LANE_LABELS[lane]}
            </span>
          </button>
        ))}

        {/* Render cards on top of lanes */}
        {cards.map((card) => {
          const leftPercent = card.lane * 33.333 + 2;
          const widthPercent = 29.5;
          const isHit = card.state === "hit";
          const isWrong = card.state === "wrong";
          const isMissed = card.state === "missed";
          // Derive border-color class from bg-* family color (e.g. bg-blue-400 → border-blue-400)
          const borderAccent = card.familyColor.replace("bg-", "border-");
          return (
            <div
              key={card.id}
              className={cn(
                "absolute flex items-center justify-center rounded-xl font-extrabold text-lg shadow-md pointer-events-none",
                "transition-all overflow-hidden",
                isHit &&
                  "scale-125 opacity-0 bg-green-100 border-2 border-green-400 text-green-800",
                isWrong &&
                  "scale-75 opacity-30 bg-red-100 border-2 border-red-300 text-red-800",
                isMissed &&
                  "opacity-20 scale-90 bg-white border-2 border-slate-200",
                !isHit &&
                  !isWrong &&
                  !isMissed &&
                  `bg-white border-l-4 border-r-0 border-t-0 border-b-0 ${borderAccent} text-slate-900 shadow-lg ring-1 ring-slate-200`,
              )}
              style={{
                left: `${leftPercent}%`,
                width: `${widthPercent}%`,
                height: CARD_HEIGHT,
                top: card.y,
                transition: reducedMotion
                  ? "none"
                  : isHit || isWrong
                    ? "all 0.3s ease-out"
                    : "none",
              }}
            >
              <span className="mr-1.5 text-xl">{card.familyIcon}</span>
              <span className="truncate">{card.word}</span>
            </div>
          );
        })}
      </div>

      {/* Combo bar */}
      {combo >= 2 && (
        <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-orange-500 to-red-500 text-white text-sm font-extrabold shadow-lg streak-fire z-10">
          {"🔥"} {combo}x COMBO
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// HUD
// ═══════════════════════════════════════════════════════════════════════════

function RhymeHUD({
  prompt,
  promptLabel,
  familyPattern,
  familyColor,
  familyIcon,
  score,
  combo,
  lives,
  worldName,
  worldIcon,
  roundLabel,
}: {
  prompt: string;
  promptLabel: string;
  familyPattern: string;
  familyColor: string;
  familyIcon: string;
  score: number;
  combo: number;
  lives: number | null;
  worldName: string;
  worldIcon: string;
  roundLabel: string;
}) {
  return (
    <div className="space-y-2 max-w-[480px] mx-auto">
      {/* Prompt chip */}
      <div className="bg-gradient-to-r from-slate-800 to-slate-700 text-white px-5 py-3 rounded-xl font-extrabold text-xl text-center shadow-lg border border-white/10 flex items-center justify-center gap-3">
        <span className="text-2xl">{familyIcon}</span>
        <span>
          {promptLabel}{" "}
          <span className="text-yellow-300 underline decoration-wavy">
            {prompt}
          </span>
          ?
        </span>
        <span
          className={cn(
            "shrink-0 whitespace-nowrap px-2 py-0.5 rounded-full text-sm font-bold border",
            familyColor.replace("bg-", "border-"),
            "bg-white text-slate-700",
          )}
        >
          {familyPattern}
        </span>
      </div>

      {/* Stats bar */}
      <div className="flex items-center justify-between gap-2 flex-wrap text-sm">
        <div className="flex gap-2">
          <span className="flex items-center gap-1 px-3 py-1.5 bg-yellow-100 text-yellow-800 rounded-full font-bold shadow-sm">
            {"⭐"} {score}
          </span>
          {combo > 1 && (
            <span
              className={cn(
                "flex items-center gap-1 px-3 py-1.5 rounded-full font-bold shadow-sm",
                combo >= 5
                  ? "bg-red-100 text-red-700 streak-fire"
                  : "bg-orange-100 text-orange-700",
              )}
            >
              {"⚡"} x{combo}
            </span>
          )}
          {lives !== null && (
            <span className="flex items-center gap-1 px-3 py-1.5 bg-pink-50 text-pink-700 rounded-full">
              {Array.from({ length: Math.max(0, lives) }, (_, i) => (
                <span key={i}>{"❤️"}</span>
              ))}
            </span>
          )}
        </div>
        <div className="flex gap-2 items-center">
          <span className="text-lg">{worldIcon}</span>
          <span className="text-xs font-medium text-slate-500">
            {worldName}
          </span>
          <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-medium">
            {roundLabel}
          </span>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Core game component
// ═══════════════════════════════════════════════════════════════════════════

function RhymeRideCore({
  onFinish,
  reducedEffects,
  worlds,
  speedMultiplier,
  isPractice,
  promptLabel,
}: {
  onFinish: (result: GameResult) => void;
  reducedEffects: boolean;
  worlds: World[];
  isPractice: boolean;
  speedMultiplier: number;
  promptLabel: string;
}) {
  const { t, i18n } = useTranslation();

  const practice = usePracticeRound();
  // ── State ──
  const [worldIdx, setWorldIdx] = useState(0);
  const [roundIdx, setRoundIdx] = useState(0);
  const [familyIdx, setFamilyIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>("playing");
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [totalCorrect, setTotalCorrect] = useState(0);
  const [totalRounds, setTotalRounds] = useState(0);
  const [, setShowdownCorrect] = useState(0);
  const [moving, setMoving] = useState(false);
  const [showEnding, setShowEnding] = useState(false);
  const mistakes = useRef(0);

  const [cards, setCards] = useState<LaneCard[]>([]);
  const [prompt, setPrompt] = useState("");
  const [currentFamily, setCurrentFamily] = useState<RhymeFamily | null>(null);
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackType, setFeedbackType] = useState<
    "positive" | "negative" | "neutral"
  >("neutral");

  // Missed families to recycle
  const missedFamiliesRef = useRef<RhymeFamily[]>([]);
  const animRef = useRef<number>(0);
  const cardIdRef = useRef(0);

  const liveCards = useRef(cards);
  liveCards.current = cards;
  const onCardsPassed = useRef<(hadCorrect: boolean) => void>(() => {});
  const world = worlds[worldIdx];
  const speed = (BASE_SPEED + worldIdx * SPEED_RAMP) * speedMultiplier;

  /**
   * Shared helper: register a successful decision (correct tap OR correct pass).
   * Increments combo, updates max streak, adds to score, increments totalCorrect.
   * Returns the new combo value for feedback text.
   */
  const registerSuccess = useCallback(
    (points: number): number => {
      const newCombo = combo + 1;
      setCombo(newCombo);
      setMaxStreak((m) => Math.max(m, newCombo));
      setTotalCorrect((c) => c + 1);
      setScore((s) => s + points);
      return newCombo;
    },
    [combo],
  );

  // ── Spawn a round ──
  const spawnRound = useCallback(
    (family?: RhymeFamily) => {
      const w = worlds[worldIdx];
      if (!w) return;

      // Pick family: from missed queue, or cycle through world families
      let fam: RhymeFamily;
      if (family) {
        fam = family;
      } else if (missedFamiliesRef.current.length > 0) {
        fam = missedFamiliesRef.current.shift()!;
      } else {
        fam = w.families[familyIdx % w.families.length];
        setFamilyIdx((i) => i + 1);
      }

      setCurrentFamily(fam);

      // Pick prompt word and one correct answer (different from prompt)
      const available = fam.words.filter(() => true);
      const promptWord = pick(available);
      const correctPool = available.filter((w) => w !== promptWord);
      const correctWord =
        correctPool.length > 0 ? pick(correctPool) : promptWord;

      // Pick 2 distractors
      const dists = pickN(fam.distractors, 2);

      // Assign to 3 lanes randomly
      const allWords = shuffle([
        { word: correctWord, correct: true },
        { word: dists[0] || "nope", correct: false },
        { word: dists[1] || "nah", correct: false },
      ]);

      const newCards: LaneCard[] = allWords.map((item, i) => ({
        id: `card-${++cardIdRef.current}`,
        word: item.word,
        lane: i as 0 | 1 | 2,
        correct: item.correct,
        familyColor: fam.color,
        familyIcon: fam.icon,
        y: -CARD_HEIGHT - Math.random() * 30,
        state: "falling" as const,
      }));

      setPrompt(promptWord);
      liveCards.current = newCards;
      setShowEnding(false);
      setCards(newCards);
      setPhase("playing");
    },
    [worlds, worldIdx, familyIdx],
  );

  // ── Spawn showdown round (rapid-fire single cards) ──
  const showdownQueueRef = useRef<
    { word: string; correct: boolean; family: RhymeFamily }[]
  >([]);

  const spawnShowdown = useCallback(() => {
    const w = worlds[worldIdx];
    if (!w) return;

    const queue: { word: string; correct: boolean; family: RhymeFamily }[] = [];
    for (let i = 0; i < SHOWDOWN_CARDS; i++) {
      const fam = pick(w.families);
      const isCorrect = Math.random() > 0.3;
      const word = isCorrect ? pick(fam.words) : pick(fam.distractors);
      queue.push({ word, correct: isCorrect, family: fam });
    }
    showdownQueueRef.current = queue;
    setShowdownCorrect(0);
    setPhase("showdown");

    // Show first showdown card
    advanceShowdown(queue, w);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [worlds, worldIdx]);

  const advanceShowdown = useCallback(
    (queue: typeof showdownQueueRef.current, _w: World) => {
      void _w;
      if (queue.length === 0) {
        // Showdown done — transition back
        setPhase("worldTransition");
        return;
      }
      const next = queue[0];
      const fam = next.family;
      setShowEnding(false);
      setCurrentFamily(fam);

      const lane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
      const card: LaneCard = {
        id: `sd-${++cardIdRef.current}`,
        word: next.word,
        lane,
        correct: next.correct,
        familyColor: fam.color,
        familyIcon: fam.icon,
        y: -CARD_HEIGHT,
        state: "falling",
      };
      liveCards.current = [card];
      setCards([card]);
      setPrompt(pick(fam.words.filter((w) => w !== next.word)));
    },
    [],
  );

  // ── Initial spawn ──
  useEffect(() => {
    spawnRound();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // only on mount

  // ── Animation loop ──
  useEffect(() => {
    if (isPractice || (phase !== "playing" && phase !== "showdown")) return;

    const isShowdown = phase === "showdown";
    const currentSpeed = isShowdown ? speed * SHOWDOWN_SPEED_MULT : speed;

    const animate = () => {
      const prev = liveCards.current;
      const next = prev.map((c) => {
        if (c.state !== "falling") return c;
        const y = c.y + currentSpeed;
        return {
          ...c,
          y,
          state:
            y > FIELD_HEIGHT + CARD_HEIGHT
              ? ("missed" as const)
              : ("falling" as const),
        };
      });
      liveCards.current = next;
      setCards(next);
      if (
        prev.some((c) => c.state === "falling") &&
        next.every((c) => c.state !== "falling")
      ) {
        onCardsPassed.current(
          prev.some((c) => c.correct && c.state === "falling"),
        );
        return;
      }
      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, [phase, speed, worldIdx, isPractice]);

  function practiceMiss() {
    if (practice.waiting) return;
    mistakes.current++;
    setShowEnding(true);
    const showdown = phase === "showdown";
    const retry = practice.miss() === "retry";
    const sameCards = cards.map((c) => ({
      ...c,
      state: "falling" as const,
      y: -CARD_HEIGHT,
    }));
    const answer = cards.find((c) => c.correct);
    setCombo(0);
    setFeedbackType("neutral");
    setFeedbackText(
      retry
        ? t("games.practice.retry")
        : answer
          ? t("games.practice.answer", { answer: answer.word })
          : t("games.practice.letPass", { word: cards[0]?.word }),
    );
    setPhase(showdown ? "showdownFeedback" : "feedback");
    practice.after(retry ? RETRY_MS : ANSWER_MS, () => {
      setFeedbackText("");
      if (retry) {
        liveCards.current = sameCards;
        setCards(sameCards);
        setPhase(showdown ? "showdown" : "playing");
        return;
      }
      practice.reset();
      if (showdown) {
        const queue = showdownQueueRef.current;
        queue.shift();
        setPhase("showdown");
        advanceShowdown(queue, worlds[worldIdx]);
      } else {
        setTotalRounds((r) => r + 1);
        if (roundIdx + 1 >= ROUNDS_PER_WORLD) spawnShowdown();
        else {
          setRoundIdx((r) => r + 1);
          spawnRound();
        }
      }
    });
  }

  // ── Miss handler (called when cards fall off screen) ──
  const handleMiss = useCallback(() => {
    mistakes.current++;
    if (currentFamily) {
      missedFamiliesRef.current.push(currentFamily);
    }
    setCombo(0);
    setLives(lives - 1);
    if (lives <= 1) {
      setPhase("gameOver");
      return;
    }
    setFeedbackText(t("games.rhymeRide.tooSlow"));
    setFeedbackType("negative");
    setPhase("feedback");
    practice.after(1000, () => {
      setFeedbackText("");
      setTotalRounds((r) => r + 1);
      if (roundIdx + 1 >= ROUNDS_PER_WORLD) {
        handleWorldEnd();
      } else {
        setRoundIdx((r) => r + 1);
        spawnRound();
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentFamily, roundIdx, spawnRound, lives, practice]);

  // ── Showdown distractor pass-through (correct decision — reward) ──
  const handleShowdownDistractorPass = useCallback(() => {
    practice.reset();
    const nc = registerSuccess(15); // reward for correct pass
    setFeedbackText(
      nc >= 3
        ? `${t("games.rhymeRide.showdownGoodEye")} x${nc}`
        : t("games.rhymeRide.showdownGoodEye"),
    );
    setFeedbackType("positive");
    setPhase("showdownFeedback");
    practice.after(600, () => {
      setFeedbackText("");
      const queue = showdownQueueRef.current;
      queue.shift();
      if (queue.length === 0) {
        setPhase("worldTransition");
      } else {
        setPhase("showdown");
        advanceShowdown(queue, worlds[worldIdx]);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [worldIdx, advanceShowdown, registerSuccess]);

  onCardsPassed.current = (hadCorrect) => {
    if (practice.waiting) return;
    if (phase === "showdown" && !hadCorrect) handleShowdownDistractorPass();
    else handleMiss();
  };

  // ── Lane tap handler ──
  const handleLaneTap = useCallback(
    (lane: 0 | 1 | 2) => {
      if (
        practice.waiting ||
        phase === "feedback" ||
        phase === "worldTransition" ||
        phase === "gameOver" ||
        phase === "showdownFeedback"
      )
        return;

      // In showdown mode
      if (phase === "showdown") {
        const card = cards.find(
          (c) => c.lane === lane && c.state === "falling",
        );
        if (!card) return;

        const queue = showdownQueueRef.current;
        const currentItem = queue[0];
        if (!currentItem) return;

        if (!currentItem.correct && isPractice) {
          practiceMiss();
          return;
        }
        practice.reset();
        if (currentItem.correct) {
          // Should tap — correct!
          setCards((prev) =>
            prev.map((c) =>
              c.id === card.id ? { ...c, state: "hit" as const } : c,
            ),
          );
          setShowdownCorrect((c) => c + 1);
          const nc = registerSuccess(20); // reward for correct showdown tap
          setFeedbackText(
            nc >= 3
              ? `${t("games.rhymeRide.showdownHit")} x${nc}`
              : t("games.rhymeRide.showdownHit"),
          );
          setFeedbackType("positive");
        } else {
          mistakes.current++;
          // Shouldn't tap — it's a distractor → gentle penalty
          setCards((prev) =>
            prev.map((c) =>
              c.id === card.id ? { ...c, state: "wrong" as const } : c,
            ),
          );
          setCombo(0);
          setFeedbackText(t("games.rhymeRide.showdownNotRhyme"));
          setFeedbackType("negative");
        }
        setPhase("showdownFeedback");

        practice.after(600, () => {
          setFeedbackText("");
          queue.shift();
          if (queue.length === 0) {
            setPhase("worldTransition");
          } else {
            setPhase("showdown");
            advanceShowdown(queue, worlds[worldIdx]);
          }
        });
        return;
      }

      // Normal play mode
      const inZone = cards.filter(
        (c) =>
          c.state === "falling" &&
          c.y >= HIT_ZONE_TOP - 20 &&
          c.y <= HIT_ZONE_BOTTOM + 20,
      );

      // Find card in tapped lane (prefer ones in hit zone, fallback to any falling)
      let target = inZone.find((c) => c.lane === lane);
      if (!target) {
        target = cards.find((c) => c.lane === lane && c.state === "falling");
      }
      if (!target) return; // no card in that lane

      if (target.correct) {
        practice.reset();
        // ── Correct hit ──
        setCards((prev) =>
          prev.map((c) =>
            c.id === target!.id
              ? { ...c, state: "hit" as const }
              : c.state === "falling"
                ? { ...c, state: "missed" as const }
                : c,
          ),
        );
        const nc = registerSuccess(10 * (combo + 1));
        setFeedbackText(
          nc >= 5
            ? `${t("games.shared.amazing")} "${target.word}" x${nc}`
            : nc >= 3
              ? `${t("games.shared.greatJob")} "${target.word}" x${nc}`
              : `${t("games.shared.goodWork")} "${target.word}"!`,
        );
        setFeedbackType("positive");
        setPhase("feedback");

        const nextRound = roundIdx + 1;
        setTotalRounds((r) => r + 1);

        practice.after(900, () => {
          setFeedbackText("");

          // Check for showdown trigger
          if (
            isPractice
              ? nextRound >= ROUNDS_PER_WORLD
              : (totalCorrect + 1) % SHOWDOWN_EVERY === 0
          ) {
            spawnShowdown();
            return;
          }

          if (nextRound >= ROUNDS_PER_WORLD) {
            handleWorldEnd();
          } else {
            setRoundIdx(nextRound);
            spawnRound();
          }
        });
      } else {
        if (isPractice) {
          practiceMiss();
          return;
        }
        mistakes.current++;
        // ── Wrong hit ──
        setCards((prev) =>
          prev.map((c) =>
            c.id === target!.id ? { ...c, state: "wrong" as const } : c,
          ),
        );
        setCombo(0);
        setLives((l) => {
          const nl = l - 1;
          if (nl <= 0) setPhase("gameOver");
          return nl;
        });
        setFeedbackText(`${t("games.shared.keepTrying")} "${target.word}"`);
        setFeedbackType("negative");

        // Don't advance yet — let remaining cards keep falling
        setTimeout(() => setFeedbackText(""), 1200);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      phase,
      cards,
      combo,
      prompt,
      roundIdx,
      totalCorrect,
      spawnRound,
      spawnShowdown,
      worldIdx,
    ],
  );

  // ── World end ──
  const handleWorldEnd = useCallback(() => {
    if (!isPractice && worldIdx + 1 >= worlds.length) {
      // All worlds done — finish
      finishGame();
    } else {
      setPhase("worldTransition");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [worlds, worldIdx, isPractice]);

  const advanceWorld = useCallback(() => {
    setWorldIdx((w) => w + 1);
    setRoundIdx(0);
    setFamilyIdx(1);
    setLives((l) => Math.min(l + 1, 3)); // bonus life between worlds
    const nextWorld = worlds[worldIdx + 1];
    if (nextWorld) spawnRound(nextWorld.families[0]);
  }, [worlds, worldIdx, spawnRound]);

  const finishGame = useCallback(() => {
    onFinish({
      gameKey: "rhymo_rhyme_rocket",
      score,
      accuracy:
        (100 * totalCorrect) /
        Math.max(
          ROUNDS_PER_WORLD * worlds.length,
          totalCorrect + mistakes.current,
        ),
      total: totalRounds || ROUNDS_PER_WORLD * worlds.length,
      streakMax: maxStreak,
      roundsCompleted: totalRounds,
    });
  }, [worlds, score, totalRounds, totalCorrect, maxStreak, onFinish]);

  // ── Keyboard handler ──
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;
      const key = e.key.toLowerCase();
      const numIdx = LANE_KEYS_NUM.indexOf(key);
      const alphaIdx = LANE_KEYS_ALPHA.indexOf(key);
      const lane = numIdx >= 0 ? numIdx : alphaIdx >= 0 ? alphaIdx : -1;
      if (lane >= 0 && lane <= 2) {
        e.preventDefault();
        handleLaneTap(lane as 0 | 1 | 2);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleLaneTap]);

  // ═══ Render states ═══

  // Game over
  if (phase === "gameOver") {
    return (
      <div className="text-center space-y-5 py-8 slide-up-fade max-w-md mx-auto">
        <div className="text-6xl bounce-in">{"🎵"}</div>
        <h3 className="text-2xl font-extrabold text-slate-800">
          {t("games.rhymeRide.rideComplete")}
        </h3>
        <p className="text-lg text-slate-600">
          {t("games.rhymeRide.score")}:{" "}
          <span className="font-bold text-purple-600">{score}</span>
          {" | "}
          {t("games.rhymeRide.bestStreak")}:{" "}
          <span className="font-bold text-orange-600">{maxStreak}</span>
        </p>
        {maxStreak >= 5 && (
          <div className="inline-block px-4 py-2 bg-gradient-to-r from-yellow-400 to-orange-400 text-white font-bold rounded-full shadow-lg">
            {"🏆"} {t("games.rhymeRide.perfectChain")}
          </div>
        )}
        <button
          className="px-8 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold rounded-xl shadow-lg hover:scale-105 active:scale-95 transition-transform"
          onClick={finishGame}
        >
          {t("games.rhymeRide.finish")}
        </button>
      </div>
    );
  }

  // World transition
  if (phase === "worldTransition") {
    const nextWorld = worlds[worldIdx + 1];
    return (
      <div className="text-center space-y-5 py-8 slide-up-fade max-w-md mx-auto">
        <div className="text-6xl bounce-in">{world?.icon}</div>
        <h3 className="text-2xl font-extrabold text-slate-800">
          {t("games.rhymeRide.worldComplete", {
            world: world ? pickLocale(world.names, world.names.en) : "",
          })}
        </h3>
        <div className="flex gap-4 justify-center">
          <div className="bg-white/80 rounded-xl px-4 py-3 shadow-sm">
            <p className="text-2xl font-extrabold text-yellow-600">{score}</p>
            <p className="text-xs text-slate-500">
              {t("games.rhymeRide.score")}
            </p>
          </div>
          <div className="bg-white/80 rounded-xl px-4 py-3 shadow-sm">
            <p className="text-2xl font-extrabold text-orange-600">
              {maxStreak}
            </p>
            <p className="text-xs text-slate-500">
              {t("games.rhymeRide.bestStreak")}
            </p>
          </div>
        </div>
        {nextWorld ? (
          <button
            className="px-8 py-3 bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-bold rounded-xl shadow-lg hover:scale-105 active:scale-95 transition-transform"
            onClick={advanceWorld}
          >
            {"🚀"}{" "}
            {t("games.rhymeRide.nextWorld", {
              world: pickLocale(nextWorld.names, nextWorld.names.en),
            })}
          </button>
        ) : (
          <button
            className="px-8 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold rounded-xl shadow-lg hover:scale-105 active:scale-95 transition-transform"
            onClick={finishGame}
          >
            {"🌟"} {t("games.rhymeRide.seeResults")}
          </button>
        )}
      </div>
    );
  }

  if (!world || !currentFamily) return null;
  const ending = currentFamily.pattern.slice(1);
  const single = cards.length === 1;
  const saying = single ? t("earlyPlay.match") : promptLabel;

  return (
    <div className="space-y-3">
      {/* HUD */}
      <RhymeHUD
        prompt={prompt}
        promptLabel={
          isPractice && cards.length === 1 ? t("earlyPlay.match") : promptLabel
        }
        familyPattern={currentFamily.pattern}
        familyColor={currentFamily.color}
        familyIcon={currentFamily.icon}
        score={score}
        combo={combo}
        lives={isPractice ? null : lives}
        worldName={pickLocale(world.names, world.names.en)}
        worldIcon={world.icon}
        roundLabel={
          phase === "showdown" || phase === "showdownFeedback"
            ? t("games.rhymeRide.showdownLabel")
            : `${roundIdx + 1}/${ROUNDS_PER_WORLD}`
        }
      />

      {isPractice ? (
        <Experiment key={cards[0]?.id} title={t("vault.hear")}>
          {cards.map((card) => (
            <div key={card.id} className="bb-options">
              <strong>
                {prompt} · {card.word}
              </strong>
              <InstructionReadAloud
                text={prompt + ". " + card.word + "."}
                language={i18n.language.startsWith("es") ? "es" : "en"}
              />
            </div>
          ))}
        </Experiment>
      ) : (
        <p className="text-center font-semibold">
          {t("vault.letters")} <strong>{currentFamily.pattern}</strong>
        </p>
      )}
      {/* Lane field */}
      {isPractice ? (
        <>
          <div className="bb-ride" aria-hidden="true">
            <span
              style={{
                left:
                  (single
                    ? 100
                    : ((roundIdx +
                        (feedbackType === "positive" && feedbackText ? 1 : 0)) *
                        100) /
                      ROUNDS_PER_WORLD) + "%",
              }}
            >
              🚲
            </span>
            <b>{single ? "🏁" : world.icon}</b>
          </div>
          <PracticeTools
            text={
              saying +
              " " +
              prompt +
              "? " +
              cards.map((c) => c.word).join(". ") +
              (single ? ". " + t("earlyPlay.pass") : "")
            }
            moving={moving && !reducedEffects}
            toggle={reducedEffects ? undefined : () => setMoving((m) => !m)}
          />
          <div
            className={
              "bb-picks bb-lanes" +
              (moving && !reducedEffects ? " bb-moving" : "")
            }
          >
            {cards.map((card) => (
              <button
                type="button"
                key={card.id}
                aria-label={
                  single ? card.word : t("earlyPlay.lane", { n: card.lane + 1 })
                }
                aria-describedby={card.id}
                disabled={practice.waiting}
                onClick={() => handleLaneTap(card.lane)}
              >
                <span aria-hidden="true">{single ? "♫" : card.lane + 1}</span>
                <span id={card.id}>
                  {(card.state === "hit" ||
                    (feedbackText && feedbackType === "positive")) &&
                  card.word.endsWith(ending) ? (
                    <>
                      {card.word.slice(0, -ending.length)}
                      <mark>{ending}</mark>
                    </>
                  ) : (
                    card.word
                  )}
                </span>
              </button>
            ))}
          </div>
          {single && (
            <div className="text-center">
              <button
                type="button"
                className="bb-pass"
                disabled={phase !== "showdown" || practice.waiting}
                onClick={() => {
                  if (phase === "showdown" && !practice.waiting) {
                    if (cards[0].correct) practiceMiss();
                    else handleShowdownDistractorPass();
                  }
                }}
              >
                {t("earlyPlay.pass")} →
              </button>
            </div>
          )}
          {showEnding && (
            <p className="text-center text-indigo-900 font-bold">
              {t("earlyPlay.ending", { word: prompt })} {currentFamily.pattern}
            </p>
          )}
        </>
      ) : (
        <LaneField
          cards={cards}
          onLaneTap={handleLaneTap}
          worldTheme={world.theme}
          reducedMotion={reducedEffects}
          combo={combo}
        />
      )}

      {/* Feedback overlay */}
      {feedbackText && (
        <div
          role="status"
          className={cn(
            "text-center py-2 rounded-xl font-bold text-sm max-w-[480px] mx-auto",
            feedbackType === "positive"
              ? "bg-green-100 text-green-800 bounce-in"
              : feedbackType === "negative"
                ? "bg-red-100 text-red-800 shake"
                : "bg-yellow-100 text-yellow-800 bounce-in",
          )}
        >
          {feedbackText}
        </div>
      )}

      {/* Keyboard hint */}
      <p className="text-center text-sm text-slate-600 max-w-[480px] mx-auto">
        {isPractice
          ? single
            ? t("earlyPlay.rhyme")
            : t("earlyPlay.keyboard")
          : t("games.rhymeRide.keyboardHint")}
      </p>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Export — wraps core in GameShell for briefing + results
// ═══════════════════════════════════════════════════════════════════════════

export default function RhymeRideGame({
  config,
  onComplete,
}: {
  config?: any;
  onComplete?: (result: GameResult) => void;
}) {
  const { t, i18n } = useTranslation();
  const band = getGradeBand(config);
  const worlds = getWorldsForBand(band, i18n.language);
  // g3_5 plays the same mechanic ~25% faster with a tighter reflex window.
  const speedMultiplier = band === "g3_5" ? 1.25 : 1;
  // g3_5 families are ending patterns (-tion, -ment), not strict rhymes,
  // so the round prompt asks for the pattern instead of the rhyme.
  const promptLabel =
    band === "g3_5"
      ? t("games.rhymeRide.whichEndsLike", {
          defaultValue: "Which word ends like",
        })
      : t("games.rhymeRide.whichRhymes");

  const briefing: MissionBriefing = {
    title: t("games.rhymeRide.briefingTitle"),
    story: t("games.rhymeRide.briefingStory"),
    icon: "🚲",
    chapterLabel: t("games.rhymeRide.title"),
    themeColor: "purple",
    tips: [
      t("games.rhymeRide.tipTapLane"),
      t("games.rhymeRide.tipKeyboard"),
      t("games.rhymeRide.tipCombos"),
      t("games.rhymeRide.tipShowdown"),
    ],
    controlInstructions: {
      keyboard: [
        "Use Tab to reach lane controls and Enter or Space to choose.",
      ],
      buttons: [
        "Choose the word that rhymes with the target.",
        "Say the ending sounds out loud.",
      ],
    },
  };

  return (
    <GameShell
      remix={band === "k2" ? <PracticeRemix kind="rhyme" /> : undefined}
      gameKey="rhymo_rhyme_rocket"
      title={t("games.rhymeRide.title", { defaultValue: "Rhyme & Ride" })}
      briefing={
        band === "k2"
          ? {
              ...briefing,
              compact: true,
              story: t("earlyPlay.rhyme"),
              tips: [],
              controlInstructions: { buttons: [t("earlyPlay.rhyme")] },
            }
          : briefing
      }
      onComplete={onComplete!}
      useReportedAccuracy
      scoreDisplay="points"
    >
      {({ onFinish, reducedEffects }) => (
        <RhymeRideCore
          key={i18n.language}
          onFinish={onFinish}
          reducedEffects={reducedEffects}
          worlds={worlds}
          isPractice={band === "k2"}
          speedMultiplier={speedMultiplier}
          promptLabel={promptLabel}
        />
      )}
    </GameShell>
  );
}
