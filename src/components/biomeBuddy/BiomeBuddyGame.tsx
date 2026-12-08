/**
 * Biome Buddy — the five-screen loop (design §2):
 *   Choose (Imagine) → Create → Test & Learn (Play) → Name & Save (Share)
 *   → Revise (Reflect), and back around.
 *
 * No network calls here. The public workshop uses on-device storage; the
 * Set 3 activity supplies learner-scoped storage and a milestone callback.
 *
 * Feedback, never failure: stat changes are information about fit; the only
 * progression signal is iteration (tests run in Guided), never a score.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./biomeBuddy.css";
import { useReducedGameEffects } from "@/components/games/shared/useReducedGameEffects";
import {
  CATEGORY_EMOJI,
  PATTERN_EMOJI,
  TRAITS,
  cloneRecipe,
  computeStats,
  diffBuilds,
  recordExperiment,
  nextUnlock,
  recipeKey,
  starterRecipe,
  unlockedPickers,
  type Band,
  type Biome,
  type BuddyRecipe,
  type NameAdjective,
  type NameNoun,
  type Pattern,
  type Picker,
  type TestSummary,
  type TraitOption,
} from "./biomeBuddyModel";
import {
  CATEGORY_LABEL,
  WONDER_POOL,
  renderBuddyName,
} from "./biomeBuddyContent";
import {
  clearDraft,
  deleteBuddy,
  loadDraft,
  loadGallery,
  loadProgress,
  newBuddyId,
  saveBuddy,
  saveDraft,
  saveProgress,
  type ProgressState,
  type SavedBuddy,
  type StorageLike,
} from "./biomeBuddyStorage";
import Overlay from "./Overlay";
import ScienceCard from "./ScienceCard";
import { useBuddyLocale } from "./useBuddyLocale";
import ChooseScreen from "./screens/ChooseScreen";
import CreateScreen from "./screens/CreateScreen";
import NameScreen, { type SaveNote } from "./screens/NameScreen";
import TestLearnScreen from "./screens/TestLearnScreen";
import TitleScreen from "./screens/TitleScreen";
import type { TraitChange } from "./TraitFeedback";

type Screen = "title" | "choose" | "create" | "name";

export interface BiomeBuddyGameProps {
  storage?: StorageLike | null;
  classBand?: Band;
  onMilestone?: () => void;
  /** Enter home selection for a new Buddy instead of resuming the draft. */
  startNew?: boolean;
  /** Clear the entry intent after selecting a home or returning to My Buddies. */
  onNewEntryHandled?: () => void;
  /** A validated recipe to start a NEW build from ("Make my own version").
   *  The game copies it — the shared snapshot is never touched. */
  remixRecipe?: BuddyRecipe | null;
}

function upsert(list: SavedBuddy[], buddy: SavedBuddy): SavedBuddy[] {
  const next = list.slice();
  const index = next.findIndex((entry) => entry.id === buddy.id);
  if (index >= 0) next[index] = buddy;
  else next.push(buddy);
  return next;
}

export default function BiomeBuddyGame({
  storage,
  classBand,
  onMilestone,
  remixRecipe = null,
  startNew = false,
  onNewEntryHandled,
}: BiomeBuddyGameProps) {
  const { t, lang, L } = useBuddyLocale();
  const { reducedEffects } = useReducedGameEffects();

  // ---- persistent-ish state, restored from the on-device draft ----
  const initialDraft = useMemo(() => loadDraft(storage), [storage]);
  const initialProgress = useMemo(() => loadProgress(storage), [storage]);
  const [progress, setProgress] = useState<ProgressState>(initialProgress);
  const progressRef = useRef(initialProgress);
  const [band, setBand] = useState<Band>(
    classBand ?? initialDraft?.band ?? initialProgress.band ?? "k2",
  );
  const [recipe, setRecipe] = useState<BuddyRecipe>(
    initialDraft?.recipe ?? starterRecipe(),
  );
  const [currentId, setCurrentId] = useState<string | null>(
    initialDraft?.id ?? null,
  );
  const [named, setNamed] = useState<boolean>(initialDraft?.named ?? false);
  const [lastTested, setLastTested] = useState<Pick<
    BuddyRecipe,
    "biome" | "traits"
  > | null>(initialDraft?.lastTested ?? null);
  const [lastTest, setLastTest] = useState<TestSummary | null>(
    initialDraft?.lastTest ?? null,
  );
  const [testBaseline, setTestBaseline] = useState<BuddyRecipe | null>(
    initialDraft?.baseline ?? initialDraft?.lastTest?.snapshot?.after ?? null,
  );
  // Browse a new home separately: the current draft stays resumable until
  // Select commits the new build, including when changing levels on the title.
  const [newHome, setNewHome] = useState<{ biome: Biome; band: Band } | null>(
    startNew ? { biome: "earth", band } : null,
  );
  const [hasActiveBuild, setHasActiveBuild] = useState(!!initialDraft);
  const [screen, setScreen] = useState<Screen>(
    startNew ? "choose" : initialDraft ? "create" : "title",
  );
  const [gallery, setGallery] = useState<SavedBuddy[]>(() =>
    loadGallery(storage),
  );
  const [undoHistory, setUndoHistory] = useState<BuddyRecipe[]>(
    initialDraft?.undo ?? [],
  );
  const [recentChange, setRecentChange] = useState<TraitChange | null>(null);
  const [restoreNote, setRestoreNote] = useState("");

  // ---- session state ----
  const [science, setScience] = useState<{
    picker: Picker;
    option: string;
    opener: HTMLElement | null;
  } | null>(null);
  /** The open Test & Learn: fresh (just tested → has side effects on Got it)
   *  or reopened from the Revise chip (read-only, no side effects). */
  const [walkthrough, setWalkthrough] = useState<{
    summary: TestSummary;
    fresh: boolean;
  } | null>(null);
  const [wonderIndex, setWonderIndex] = useState(0);
  const [pendingUnlock, setPendingUnlock] = useState<Picker | null>(null);
  const [unlockAnnounce, setUnlockAnnounce] = useState<Picker | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<SavedBuddy | null>(null);
  const [saveNote, setSaveNote] = useState<SaveNote>(null);
  const volatileGalleryRef = useRef<SavedBuddy[]>([]);
  const hasActiveBuildRef = useRef(!!initialDraft);
  const remixKeyRef = useRef<string | null>(null);

  const stats = useMemo(() => computeStats(recipe), [recipe]);
  const unlocked = useMemo(
    () => unlockedPickers(band, progress.guidedTestsCompleted),
    [band, progress.guidedTestsCompleted],
  );
  const name = renderBuddyName(recipe.name, lang);
  const wonder = WONDER_POOL[wonderIndex % WONDER_POOL.length];

  // ---- draft autosave: on every meaningful change + on unmount ----
  const latestRef = useRef({
    recipe,
    currentId,
    named,
    lastTested,
    lastTest,
    band,
    undo: undoHistory,
    baseline: testBaseline,
  });
  latestRef.current = {
    recipe,
    currentId,
    named,
    lastTested,
    lastTest,
    band,
    undo: undoHistory,
    baseline: testBaseline,
  };
  const persistDraft = useCallback(() => {
    const s = latestRef.current;
    return saveDraft(
      {
        id: s.currentId,
        band: s.band,
        recipe: s.recipe,
        lastTested: s.lastTested,
        lastTest: s.lastTest,
        named: s.named,
        undo: s.undo,
        baseline: s.baseline,
      },
      storage,
    );
  }, [storage]);
  useEffect(() => {
    if (hasActiveBuild) persistDraft();
  }, [
    recipe,
    currentId,
    named,
    lastTested,
    lastTest,
    band,
    undoHistory,
    testBaseline,
    hasActiveBuild,
    persistDraft,
  ]);
  useEffect(
    () => () => {
      if (hasActiveBuildRef.current) persistDraft();
    },
    [persistDraft],
  );
  useEffect(() => {
    if (!saveNote) return;
    const id = setTimeout(() => setSaveNote(null), 3000);
    return () => clearTimeout(id);
  }, [saveNote]);

  const commitProgress = useCallback(
    (next: ProgressState) => {
      progressRef.current = next;
      setProgress(next);
      saveProgress(next, storage);
    },
    [storage],
  );

  // ---- gallery ----
  const refreshGallery = useCallback(() => {
    setGallery(volatileGalleryRef.current.reduce(upsert, loadGallery(storage)));
  }, [storage]);

  const persistBuddy = useCallback((): string => {
    const s = latestRef.current;
    const id = s.currentId ?? newBuddyId();
    const saved: SavedBuddy = {
      id,
      recipe: cloneRecipe(s.recipe),
      savedAt: Date.now(),
      lastTest: s.lastTest,
    };
    const ok = saveBuddy(saved, storage);
    if (ok) {
      volatileGalleryRef.current = volatileGalleryRef.current.filter(
        (b) => b.id !== id,
      );
    } else {
      volatileGalleryRef.current = upsert(volatileGalleryRef.current, saved);
    }
    latestRef.current = { ...s, currentId: id };
    setCurrentId(id);
    refreshGallery();
    setSaveNote(ok ? "saved" : "local");
    return id;
  }, [refreshGallery, storage]);

  const activate = useCallback(() => {
    hasActiveBuildRef.current = true;
    setHasActiveBuild(true);
  }, []);

  const replaceBuild = useCallback(
    (
      next: BuddyRecipe,
      opts: {
        id: string | null;
        named: boolean;
        lastTest: TestSummary | null;
        tested: boolean;
      },
    ) => {
      // Nothing is lost: a build that already lives in the gallery is saved
      // in place before anything replaces it.
      if (latestRef.current.currentId) persistBuddy();
      setRecipe(next);
      setUndoHistory([]);
      setRecentChange(null);
      setRestoreNote("");
      setCurrentId(opts.id);
      setNamed(opts.named);
      setLastTested(
        opts.lastTest?.snapshot?.after ??
          (opts.tested
            ? { biome: next.biome, traits: { ...next.traits } }
            : null),
      );
      setLastTest(opts.lastTest);
      setTestBaseline(
        opts.lastTest?.snapshot?.after ??
          (opts.lastTest ? null : cloneRecipe(next)),
      );
      setNewHome(null);
      setPendingUnlock(null);
      setUnlockAnnounce(null);
      setWalkthrough(null);
      setScience(null);
      activate();
    },
    [activate, persistBuddy],
  );

  // ---- remix: "Make my own version" hands us a validated COPY ----
  // The remixer keeps their own band (a Guided child keeps the ladder; locked
  // pickers simply hold the shared choice) — design §14 Q5.
  useEffect(() => {
    if (!remixRecipe) return;
    const key = recipeKey(remixRecipe);
    if (remixKeyRef.current === key) return;
    remixKeyRef.current = key;
    replaceBuild(cloneRecipe(remixRecipe), {
      id: null,
      named: false,
      lastTest: null,
      tested: false,
    });
    setScreen("create");
  }, [remixRecipe, replaceBuild]);

  // ---- navigation / actions ----
  const startBand = useCallback((nextBand: Band) => {
    setNewHome({ biome: "earth", band: nextBand });
    setScreen("choose");
  }, []);

  const goTitle = useCallback(() => {
    if (hasActiveBuildRef.current) persistDraft();
    if (newHome) {
      setNewHome(null);
      onNewEntryHandled?.();
    }
    refreshGallery();
    setScreen("title");
  }, [persistDraft, refreshGallery, newHome, onNewEntryHandled]);

  const openBuddy = useCallback(
    (buddy: SavedBuddy) => {
      replaceBuild(cloneRecipe(buddy.recipe), {
        id: buddy.id,
        named: true,
        lastTest: buddy.lastTest ?? null,
        tested: true,
      });
      setScreen("create");
    },
    [replaceBuild],
  );

  const updateBuild = useCallback((next: BuddyRecipe) => {
    const s = latestRef.current;
    if (recipeKey(s.recipe) === recipeKey(next)) return;
    const undo = [...s.undo, cloneRecipe(s.recipe)].slice(-20);
    latestRef.current = { ...s, recipe: next, undo };
    setUndoHistory(undo);
    setRecipe(next);
    setScience(null);
    setRecentChange(null);
    setRestoreNote("");
  }, []);

  const onUndo = useCallback(() => {
    const s = latestRef.current;
    const previous = s.undo[s.undo.length - 1];
    if (!previous) return;
    const undo = s.undo.slice(0, -1);
    const recipe = cloneRecipe(previous);
    latestRef.current = { ...s, recipe, undo };
    setUndoHistory(undo);
    setRecipe(recipe);
    setRecentChange(null);
    setScience(null);
    setRestoreNote(
      t("biomeBuddy.create.undone", {
        defaultValue: "Your previous version is back.",
      }),
    );
  }, [t]);

  const onPick = useCallback(
    (picker: Picker, option: string) => {
      const before = cloneRecipe(latestRef.current.recipe);
      const after: BuddyRecipe =
        picker === "pattern"
          ? { ...before, pattern: option as Pattern }
          : { ...before, traits: { ...before.traits, [picker]: option } };
      if (recipeKey(before) === recipeKey(after)) return;
      updateBuild(after);
      setRecentChange({ picker, option, before, after: cloneRecipe(after) });
    },
    [updateBuild],
  );

  const onTest = useCallback(() => {
    const s = latestRef.current;
    // Older drafts did not preserve a full baseline. Keep their bar-only
    // comparison honest; the next experiment has an exact baseline again.
    const summary = s.baseline
      ? recordExperiment(s.baseline, s.recipe)
      : diffBuilds(s.lastTested, s.recipe);
    setWalkthrough({ summary, fresh: true });
    setLastTest(summary);
    setTestBaseline(cloneRecipe(s.recipe));
    setLastTested({ biome: s.recipe.biome, traits: { ...s.recipe.traits } });
    setWonderIndex((i) => i + 1);
    // Guided ladder: a TESTED CHANGE opens the next picker — iteration, never
    // a stat value. (An unchanged re-test is not a change.)
    if (s.band === "k2" && !summary.unchanged) {
      const p = progressRef.current;
      const unlock = nextUnlock("k2", p.guidedTestsCompleted);
      commitProgress({
        ...p,
        guidedTestsCompleted: p.guidedTestsCompleted + 1,
      });
      if (unlock) setPendingUnlock(unlock);
    }
  }, [commitProgress]);

  const onGotIt = useCallback(() => {
    const fresh = walkthrough?.fresh === true;
    setWalkthrough(null);
    if (!fresh) return; // reopened from the Revise chip — no side effects
    if (!walkthrough.summary.unchanged) onMilestone?.();
    if (latestRef.current.currentId) persistBuddy();
    if (pendingUnlock) {
      setUnlockAnnounce(pendingUnlock);
      setPendingUnlock(null);
    }
    setScreen("create");
  }, [walkthrough, pendingUnlock, persistBuddy, onMilestone]);

  const onRestoreBefore = useCallback(() => {
    const before = walkthrough?.summary.snapshot?.before;
    if (!before) return;
    updateBuild(cloneRecipe(before));
    setWalkthrough(null);
    setPendingUnlock(null);
    setScreen("create");
    setRestoreNote(
      t("biomeBuddy.create.undone", {
        defaultValue: "Your previous version is back.",
      }),
    );
  }, [walkthrough, updateBuild, t]);

  const onSaveFromName = useCallback(() => {
    persistBuddy();
    setNamed(true);
  }, [persistBuddy]);

  const onConfirmDelete = useCallback(() => {
    if (!confirmDelete) return;
    deleteBuddy(confirmDelete.id, storage);
    volatileGalleryRef.current = volatileGalleryRef.current.filter(
      (b) => b.id !== confirmDelete.id,
    );
    if (latestRef.current.currentId === confirmDelete.id) {
      hasActiveBuildRef.current = false;
      setHasActiveBuild(false);
      setCurrentId(null);
      setNamed(false);
      clearDraft(storage);
    }
    setConfirmDelete(null);
    refreshGallery();
  }, [confirmDelete, refreshGallery, storage]);

  const scienceEmoji = (picker: Picker, option: string) =>
    picker === "pattern"
      ? PATTERN_EMOJI[option as Pattern]
      : (TRAITS[picker] as Record<string, TraitOption>)[option].emoji;

  const unlockLabel = (picker: Picker) => L(CATEGORY_LABEL[picker]);
  const unlockEmoji = (picker: Picker) =>
    picker === "pattern" ? "🎨" : CATEGORY_EMOJI[picker];

  return (
    <div className={`bb-game w-full ${reducedEffects ? "bb-reduced" : ""}`}>
      {screen === "title" && (
        <TitleScreen
          classBand={classBand}
          gallery={gallery}
          resumeName={hasActiveBuild ? name : null}
          onResume={() => setScreen("create")}
          onStart={startBand}
          onOpen={openBuddy}
          onDelete={setConfirmDelete}
          reduced={reducedEffects}
        />
      )}

      {screen === "choose" && (
        <ChooseScreen
          biome={newHome?.biome ?? recipe.biome}
          onBiome={(biome: Biome) => {
            if (newHome) setNewHome({ ...newHome, biome });
            else updateBuild({ ...latestRef.current.recipe, biome });
          }}
          onSelect={() => {
            if (newHome) {
              setBand(newHome.band);
              commitProgress({ ...progressRef.current, band: newHome.band });
              replaceBuild(starterRecipe(newHome.biome), {
                id: null,
                named: false,
                lastTest: null,
                tested: false,
              });
              onNewEntryHandled?.();
            }
            setScreen("create");
          }}
          onBack={goTitle}
        />
      )}

      {screen === "create" && (
        <CreateScreen
          recipe={recipe}
          band={band}
          unlocked={unlocked}
          stats={stats}
          name={name}
          saved={currentId !== null}
          onPick={onPick}
          onLearn={(picker, option, opener) =>
            setScience({ picker, option, opener })
          }
          recentChange={recentChange}
          canUndo={undoHistory.length > 0}
          onUndo={onUndo}
          restoreNote={restoreNote}
          onTest={onTest}
          onName={() => setScreen("name")}
          onSave={persistBuddy}
          onTitle={goTitle}
          onChangeHome={() => setScreen("choose")}
          lastTest={lastTest}
          onReopenTest={() =>
            lastTest && setWalkthrough({ summary: lastTest, fresh: false })
          }
          reduced={reducedEffects}
        />
      )}

      {screen === "name" && (
        <NameScreen
          recipe={recipe}
          name={name}
          onAdjective={(id: NameAdjective) =>
            updateBuild({
              ...latestRef.current.recipe,
              name: { ...latestRef.current.recipe.name, adjective: id },
            })
          }
          onNoun={(id: NameNoun) =>
            updateBuild({
              ...latestRef.current.recipe,
              name: { ...latestRef.current.recipe.name, noun: id },
            })
          }
          onSave={onSaveFromName}
          saved={currentId !== null}
          saveNote={saveNote}
          onKeepBuilding={() => setScreen("create")}
          onTitle={goTitle}
          reduced={reducedEffects}
        />
      )}

      {saveNote && screen !== "name" && (
        <p role="status" aria-live="polite" className="sr-only">
          {saveNote === "saved"
            ? t("biomeBuddy.name.saved", {
                defaultValue: "Saved on this device! ✓",
              })
            : t("biomeBuddy.name.savedLocal", {
                defaultValue:
                  "Saved for now — this device is out of room, so it may not stick.",
              })}
        </p>
      )}

      {/* ── Overlays ── */}
      {science && (
        <ScienceCard
          category={science.picker}
          option={science.option as never}
          biome={recipe.biome}
          emoji={scienceEmoji(science.picker, science.option)}
          onClose={() => setScience(null)}
          returnFocusTo={science.opener}
        />
      )}

      {walkthrough && (
        <TestLearnScreen
          summary={walkthrough.summary}
          wonder={wonder}
          onGotIt={onGotIt}
          onRestoreBefore={onRestoreBefore}
          reduced={reducedEffects}
        />
      )}

      {unlockAnnounce && !walkthrough && (
        <div className="mx-auto max-w-xl rounded-2xl bg-[#fff4c2] p-4 my-3 flex flex-wrap items-center justify-center gap-3 text-center">
          <h3
            id="bb-unlock-title"
            className="text-xl font-extrabold text-[#3a2e22]"
            role="status"
          >
            {t("biomeBuddy.create.unlockTitle", {
              defaultValue: "New part to change: {{category}}!",
              category: unlockLabel(unlockAnnounce),
            })}
          </h3>
          <div className="text-3xl" aria-hidden>
            {unlockEmoji(unlockAnnounce)}
          </div>
          <button
            type="button"
            onClick={() => {
              setUnlockAnnounce(null);
              setScreen("create");
            }}
            className="bb-primary min-h-14 px-8 rounded-full bg-teal-700 text-white font-extrabold text-lg active:scale-95"
          >
            {t("biomeBuddy.create.unlockTry", { defaultValue: "Try it!" })}
          </button>
        </div>
      )}

      {confirmDelete && (
        <Overlay
          labelledBy="bb-delete-title"
          onClose={() => setConfirmDelete(null)}
        >
          <h3
            id="bb-delete-title"
            className="text-xl font-extrabold text-[#3a2e22]"
          >
            {t("biomeBuddy.delete.title", {
              defaultValue: "Let {{name}} go?",
              name: renderBuddyName(confirmDelete.recipe.name, lang),
            })}
          </h3>
          <p className="font-bold text-[#5a4c38]">
            {t("biomeBuddy.delete.body", {
              defaultValue:
                "It will leave this device. You can always build a new one.",
            })}
          </p>
          <div className="flex flex-col gap-2 w-full">
            <button
              type="button"
              onClick={() => setConfirmDelete(null)}
              className="bb-primary min-h-14 rounded-full bg-teal-700 text-white font-extrabold text-lg active:scale-95"
              data-autofocus
            >
              {t("biomeBuddy.delete.no", { defaultValue: "Keep it" })}
            </button>
            <button
              type="button"
              onClick={onConfirmDelete}
              className="min-h-11 rounded-full bg-white border-2 border-[#e1d0a6] text-[#3a2e22] font-bold active:scale-95"
            >
              {t("biomeBuddy.delete.yes", { defaultValue: "Yes, let it go" })}
            </button>
          </div>
        </Overlay>
      )}
    </div>
  );
}
