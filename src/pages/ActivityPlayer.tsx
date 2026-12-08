// src/pages/ActivityPlayer.tsx
import { K2InstructionPilot } from "@/components/activities/InstructionPilot";
import {
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, ApiError } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { LoadingScreen } from "@/components/RecoveryScreen";
import { GAME_COMPONENTS } from "@/components/games/gameRegistry";
import { useGradeBand } from "@/hooks/useGradeBand";
import {
  updatePersonalBestCache,
  getPersonalBestSession,
  isPersonalBestSessionCurrent,
} from "@/hooks/usePersonalBest";
import { applyG35StoryOverrides } from "@/components/games/gradeBandContent";
import { useModuleAccess } from "@/hooks/useModuleAccess";
import { useSpecialty } from "@/contexts/SpecialtyContext";
import ModuleUnavailable from "@/components/modules/ModuleUnavailable";
import { Check, Zap, Heart, Star, ArrowRight, TreePine } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useTranslation } from "react-i18next";
import { LocalizedField, resolveText } from "@/utils/localizedContent";
import { track } from "@/lib/analytics";
import ActivityHeader from "@/components/activities/ActivityHeader";
import LegacyListQuiz from "@/components/activities/quiz/LegacyListQuiz";
import K2InstantFeedbackQuiz from "@/components/activities/quiz/K2InstantFeedbackQuiz";
import type { QuizVariant } from "@/components/activities/quiz/types";
import { ACTIVITY_VISUAL_TOKENS } from "@/theme/activityVisualTokens";
import { ImageKey } from "@/theme/activityIllustrations";
import { ActivityThumb } from "@/components/shared/ActivityThumb";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { QuizQuestion as StoryQuestion } from "@/components/activities/quiz/types";

type StorySlide = {
  id: string;
  text: LocalizedField;
  icon?: string;
  imageKey?: ImageKey;
};

function safeJsonParse(raw: string): any {
  try {
    return JSON.parse(raw);
  } catch {
    return { type: "text", text: raw };
  }
}

/** Fisher-Yates shuffle — returns a new shuffled copy of indices [0..n-1] */
function shuffledIndices(n: number): number[] {
  const arr = Array.from({ length: n }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// #791 reward-free replay; `message` source: respondRewardFree, backend/src/routes/progress.ts
function isRewardFreeReplay(res: any): boolean {
  return (
    typeof res?.message === "string" &&
    res.message.startsWith("Already completed") &&
    !res.reward?.xpDelta
  );
}

// randomUUID requires HTTPS; getRandomValues also works on school LAN origins.
function newAttemptId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
}

export default function ActivityPlayer() {
  const { slug, lessonId, activityId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useTranslation();
  const gradeBand = useGradeBand();
  const { data: specialtyStatus } = useSpecialty();
  const offerSpecialty =
    specialtyStatus?.unlocked && !specialtyStatus.specialty;

  const [loading, setLoading] = useState(true);
  // `undefined` = not loaded yet; `null` = the catalog has no such module
  // (a real 404). The access policy reads that distinction directly.
  const [module, setModule] = useState<any>(undefined);
  /** A non-404 module failure: a system problem, not an access decision. */
  const [moduleLoadFailed, setModuleLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // #856: one front door for registration, visibility, grade eligibility,
  // specialization and set progression (with the teacher-assignment override).
  // A denied target never initializes a game and never posts progress.
  const access = useModuleAccess({ slug, module, attempt });
  const denialReason =
    access.status === "resolved" && !access.access.allowed
      ? access.access.reason
      : null;
  const accessAllowed = access.status === "resolved" && access.access.allowed;
  const systemProblem = moduleLoadFailed || access.status === "error";

  const retry = useCallback(() => {
    setModule(undefined);
    setModuleLoadFailed(false);
    setAttempt((n) => n + 1);
  }, []);

  // The activity is DERIVED, not stored: a state write would leave one painted
  // frame where access is allowed and the activity is not set yet, which
  // renders as "activity not found".
  const activity = useMemo(() => {
    if (!accessAllowed || !module || !lessonId || !activityId) return null;
    const targetLessonId = String(lessonId);
    const targetActivityId = String(activityId);
    let found: any = null;
    module?.units?.forEach((u: any) => {
      u?.lessons?.forEach((l: any) => {
        if (String(l.id) !== targetLessonId) return;
        const a = l?.activities?.find(
          (x: any) => String(x.id) === targetActivityId,
        );
        if (a) found = a;
      });
    });
    return found;
  }, [accessAllowed, module, lessonId, activityId]);

  const content = useMemo(
    () => (activity ? safeJsonParse(activity.content || "") : null),
    [activity],
  );

  // Band-aware view of the activity content. Applied at render time (not
  // parse time) because useGradeBand resolves async — the first paint may
  // still be on the k2 default. K-2 content passes through unchanged.
  const bandedContent = useMemo(
    () => applyG35StoryOverrides(content, slug, gradeBand),
    [content, slug, gradeBand],
  );

  const slides: StorySlide[] =
    activity?.kind === "INFO" && Array.isArray(bandedContent?.slides)
      ? bandedContent.slides
      : [];

  // INFO state
  const [slideIndex, setSlideIndex] = useState(0);
  const [mode, setMode] = useState<"story" | "quiz">("story");
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [incorrectIds, setIncorrectIds] = useState<string[]>([]);
  const [completionData, setCompletionData] = useState<any>(null);
  const [showBreak, setShowBreak] = useState(false);
  // Per-question shuffled choice order: questionId → shuffled array of original indices
  const [shuffleMap, setShuffleMap] = useState<Record<string, number[]>>({});
  const [quizVariant, setQuizVariant] = useState<QuizVariant | null>(null);

  const breakSuggestions = t("activityPlayer.breakSuggestions", {
    returnObjects: true,
  }) as string[];

  const play = useRef<{
    activityId: string;
    id: string;
    band: typeof gradeBand;
  } | null>(null);
  // The activity whose play the effect below has registered. Its controls stay
  // hidden until this matches, so a tap can never reach `handleComplete`
  // before `play` names the activity (and would be silently dropped).
  const [startedActivityId, setStartedActivityId] = useState<string | null>(
    null,
  );
  const startMsRef = useRef<number>(Date.now());
  /** #809: latches while a completion POST is in flight; released on failure. */
  const completingRef = useRef(false);

  useEffect(() => {
    startMsRef.current = Date.now();
    completingRef.current = false;
  }, [slug, lessonId, activityId]);

  useEffect(() => {
    if (mode !== "story" || slides.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;

      if (e.key === "ArrowLeft") {
        setSlideIndex((i) => Math.max(0, i - 1));
      } else if (e.key === "ArrowRight") {
        if (slideIndex < slides.length - 1) {
          setSlideIndex((i) => Math.min(slides.length - 1, i + 1));
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mode, slides.length, slideIndex]);

  // Fetch the module. A slug the policy already refuses on its own (hidden /
  // held-back content) never gets this far, so no content request goes out for
  // it; the record itself is what tells us the module is registered and which
  // grade band it belongs to.
  useEffect(() => {
    if (!slug || !lessonId || !activityId) return;
    if (denialReason) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    setLoading(true);
    // clear stale content to avoid "half-loaded" UI when rate-limited
    setModule(undefined);
    setModuleLoadFailed(false);

    api
      .getModule(slug)
      .then((m) => {
        if (cancelled) return;
        setModule(m ?? null);
      })
      .catch((err) => {
        if (cancelled) return;
        // A real 404 is an access fact ("this module does not exist"), and the
        // policy renders it exactly like held-back content so existence never
        // leaks. Anything else is an infrastructure failure and must be said
        // as one (principle 9 / a11y contract §6).
        if (err instanceof ApiError && err.status === 404) {
          setModule(null);
          return;
        }
        setModuleLoadFailed(true);
        toast({
          title: t("common.oops"),
          description: t("activity.loadError"),
          variant: "destructive",
        });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, lessonId, activityId, denialReason, attempt]); // avoid accidental reruns

  // Side effects of actually mounting an activity — the point past which a
  // game can start and a completion can be posted. `activity` is only non-null
  // once access is allowed.
  useEffect(() => {
    if (!activity) {
      play.current = null;
      setStartedActivityId(null);
      return;
    }
    // A rerender (including StrictMode effect replay) is still the same play.
    if (play.current?.activityId === String(activity.id)) return;
    play.current = {
      activityId: String(activity.id),
      id: newAttemptId(),
      band: gradeBand,
    };
    track({
      kind: "game_started",
      attempt_id: play.current.id,
      game_id: content?.gameKey || String(activity.id),
      module_slug: String(slug),
      activity_id: String(activity.id),
      grade_band: gradeBand,
    });
    // reset INFO local state (replay must start a fresh quiz session)
    setSlideIndex(0);
    setMode("story");
    setAnswers({});
    setSubmitted(false);
    setIncorrectIds([]);
    setCompletionData(null);
    setShowBreak(false);
    setQuizVariant(null);
    completingRef.current = false; // a fresh play-through may submit again
    setStartedActivityId(String(activity.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activity]); // avoid accidental reruns

  // (Re)build the shuffled choice order whenever the band-resolved question
  // set changes — the grade band may resolve after the activity loads.
  useEffect(() => {
    const qs: StoryQuestion[] = Array.isArray(bandedContent?.questions)
      ? bandedContent.questions
      : [];
    const sMap: Record<string, number[]> = {};
    for (const q of qs) {
      sMap[q.id] = shuffledIndices(q.choices.length);
    }
    setShuffleMap(sMap);
  }, [bandedContent]);

  const freezeQuizVariant = useCallback(() => {
    setQuizVariant((v) => v ?? (gradeBand === "k2" ? "instant" : "legacy"));
  }, [gradeBand]);

  const infoQuestions: StoryQuestion[] =
    activity?.kind === "INFO" && Array.isArray(bandedContent?.questions)
      ? bandedContent.questions
      : [];

  const isQuizOnly =
    activity?.kind === "INFO" &&
    bandedContent?.type === "story_quiz" &&
    slides.length === 0 &&
    infoQuestions.length > 0;

  useLayoutEffect(() => {
    if (
      (mode === "quiz" || isQuizOnly) &&
      infoQuestions.length > 0 &&
      quizVariant === null
    ) {
      freezeQuizVariant();
    }
  }, [
    mode,
    isQuizOnly,
    infoQuestions.length,
    freezeQuizVariant,
    quizVariant,
    activityId,
  ]);

  const getTimeSpentS = () => {
    const ms = Date.now() - startMsRef.current;
    return Math.max(1, Math.round(ms / 1000));
  };

  const handleComplete = async (result?: {
    reedlightBand?: import("@shared/progression/reedlight").Band;
    reedlightReport?: import("@shared/progression/reedlight").FieldReport;
    greatWorkSave?: { id: string; revision: number };
    gameKey?: string;
    score?: number;
    total?: number;
    streakMax?: number;
    roundsCompleted?: number;
  }): Promise<boolean> => {
    if (
      !slug ||
      !lessonId ||
      !activityId ||
      play.current?.activityId !== String(activityId)
    )
      return false;
    // #809: one submission per play-through. A double-tap on Finish (or a
    // game firing onFinish twice) should not send redundant HTTP requests.
    if (completingRef.current) return false;
    completingRef.current = true;
    const completionSession = getPersonalBestSession();
    const timeSpentS = getTimeSpentS();
    try {
      const { reedlightBand, ...payload } = result ?? {};
      const fieldReport =
        activityId === "reedlight-expedition" && !!payload.reedlightReport;
      const res = await api.completeActivity({
        moduleSlug: slug,
        attemptId: play.current.id,
        gradeBand: fieldReport ? reedlightBand : play.current.band,
        lessonId: String(lessonId),
        activityId: String(activityId),
        timeSpentS,
        result: result ? payload : undefined,
      });
      if (!isPersonalBestSessionCurrent(completionSession)) return false;
      // #640: trust the persisted record, not the value cached at first mount.
      // The backend reconciles GamePersonalBest on replays too, so this keeps
      // the next "Best" chip / "New Record!" claim honest for the whole session.
      if (res?.personalBest?.gameKey) {
        updatePersonalBestCache(
          res.personalBest.gameKey,
          res.personalBest,
          completionSession,
        );
      }
      // Keep the restored marsh and its map on screen after an accepted field report.
      // A retry reuses the old receipt; the next investigation starts a new one.
      if (fieldReport && play.current) {
        play.current.id = newAttemptId();
        completingRef.current = false;
      } else setCompletionData(res);
      toast({
        title: t("activity.completed"),
        description: res.reward?.xpDelta
          ? t("activityPlayer.points", { count: res.reward.xpDelta })
          : isRewardFreeReplay(res)
            ? t("activityPlayer.alreadyCounted")
            : t("activity.saved"),
      });

      // Track session completions for break-time interstitial
      const count =
        Number(sessionStorage.getItem("bb_session_completions") || "0") + 1;
      sessionStorage.setItem("bb_session_completions", String(count));
      if (count > 0 && count % 3 === 0) {
        setShowBreak(true);
      }
      return true;
    } catch {
      if (!isPersonalBestSessionCurrent(completionSession)) return false;
      // Release the latch so the student can retry a failed save; a
      // successful save keeps it latched (the results screen replaces the game).
      completingRef.current = false;
      toast({
        title: t("common.oops"),
        description: t("activity.saveError"),
        variant: "destructive",
      });
      return false;
    }
  };

  if (completionData) {
    const { reward } = completionData;
    const isReplay = isRewardFreeReplay(completionData);
    const isLevelUp = (reward?.levelDelta || 0) > 0;
    const rewardToken = ACTIVITY_VISUAL_TOKENS["reward"];

    return (
      <div className="p-6 min-h-screen flex items-center justify-center bg-slate-50">
        <Card
          className={`max-w-md w-full border-2 ${rewardToken.borderClass || "border-yellow-400"} bg-white shadow-xl animate-in zoom-in-50 duration-500`}
        >
          <CardContent className="p-8 space-y-6 text-center">
            <div className="flex justify-center mb-4">
              <div
                className={`p-4 rounded-full ${rewardToken.bubbleClass} w-20 h-20 flex items-center justify-center`}
              >
                <Check className="w-10 h-10" />
              </div>
            </div>

            <h2 className="text-3xl font-black text-brightboost-navy">
              {t("activityPlayer.complete")}
            </h2>

            <div className="space-y-4 py-4">
              <div className="flex flex-col items-center gap-2">
                {completionData.studioSaved ? (
                  <p className="text-lg font-semibold">
                    {t("games.greatWork.classroom.saved")}
                  </p>
                ) : isReplay ? (
                  <div className="text-2xl font-black text-brightboost-navy">
                    {t("activityPlayer.alreadyCounted")}
                  </div>
                ) : (
                  <>
                    <div className="text-gray-500 text-lg">
                      {t("activityPlayer.youEarned")}
                    </div>
                    <div className="text-4xl font-black text-brightboost-navy bg-brightboost-yellow/25 px-6 py-3 rounded-full flex items-center justify-center gap-2">
                      <Star className="w-8 h-8 fill-brightboost-navy text-brightboost-navy" />
                      {t("activityPlayer.points", {
                        count: reward?.xpDelta ?? 0,
                      })}
                    </div>
                  </>
                )}
              </div>

              {isLevelUp && (
                <div className="p-3 bg-purple-100 rounded-lg animate-bounce border border-purple-200">
                  <div className="text-2xl font-bold text-purple-700">
                    {t("activityPlayer.levelUp")}
                  </div>
                  <div className="text-sm text-purple-600">
                    {t("activityPlayer.gettingStronger")}
                  </div>
                </div>
              )}

              {(reward?.energyDelta > 0 || reward?.hpDelta > 0) && (
                <div className="flex justify-center gap-4 pt-2">
                  {reward.energyDelta > 0 && (
                    <div className="flex items-center gap-1 text-blue-600 bg-blue-50 px-3 py-1 rounded-full font-bold">
                      <Zap className="w-4 h-4 fill-blue-600" /> +
                      {reward.energyDelta}
                    </div>
                  )}
                  {reward.hpDelta > 0 && (
                    <div className="flex items-center gap-1 text-red-600 bg-red-50 px-3 py-1 rounded-full font-bold">
                      <Heart className="w-4 h-4 fill-red-600" /> +
                      {reward.hpDelta}
                    </div>
                  )}
                </div>
              )}

              {reward?.newAbilitiesDelta > 0 && (
                <div className="text-blue-600 font-semibold bg-blue-50 p-2 rounded border border-blue-100">
                  {t(
                    reward.newAbilitiesDelta > 1
                      ? "activityPlayer.unlockedPlural"
                      : "activityPlayer.unlocked",
                    { count: reward.newAbilitiesDelta },
                  )}{" "}
                  {"⚡"}
                </div>
              )}
            </div>

            {offerSpecialty && (
              <div
                role="status"
                className="rounded-xl bg-emerald-50 p-4 text-emerald-900"
              >
                <h3 className="font-bold">{t("specialty.inviteTitle")}</h3>
                <p>{t("specialty.inviteDescription")}</p>
              </div>
            )}
            <Button
              size="lg"
              className="w-full text-lg gap-2"
              onClick={() =>
                navigate(
                  offerSpecialty
                    ? "/student/specialty"
                    : `/student/modules/${slug}`,
                )
              }
            >
              {t(
                offerSpecialty
                  ? "specialty.inviteAction"
                  : "activityPlayer.done",
              )}{" "}
              <ArrowRight className="w-5 h-5" />
            </Button>
          </CardContent>
        </Card>

        {/* Break Time Interstitial */}
        <Dialog open={showBreak} onOpenChange={setShowBreak}>
          <DialogContent className="max-w-sm text-center">
            <DialogHeader>
              <DialogTitle className="text-2xl font-extrabold flex items-center justify-center gap-2">
                <TreePine className="w-7 h-7 text-green-600" />
                {t("activityPlayer.breakTitle")}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <p className="text-lg text-slate-700">
                {t("activityPlayer.breakBody")}
              </p>
              <div className="bg-green-50 border-2 border-green-200 rounded-xl p-4">
                <p className="text-green-800 font-semibold text-lg">
                  {
                    breakSuggestions[
                      Math.floor(Math.random() * breakSuggestions.length)
                    ]
                  }
                </p>
              </div>
            </div>
            <Button
              size="lg"
              className="w-full text-lg"
              onClick={() => setShowBreak(false)}
            >
              {t("activityPlayer.breakReady")}
            </Button>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // #856: a refused target renders a reason and a route back — never a silent
  // redirect, and never an initialized game.
  if (denialReason) {
    return <ModuleUnavailable reason={denialReason} />;
  }

  // An input the decision needs could not be loaded. Say so as a system
  // problem — never as "you have not unlocked this" or "this does not exist".
  if (systemProblem) {
    return (
      <ModuleUnavailable
        reason="system_problem"
        onRetry={retry}
        backTo={slug ? `/student/modules/${slug}` : "/student/modules"}
      />
    );
  }

  // Still deciding: keep the loading state. Falling through here would paint
  // the "not found" card for content that is about to open normally.
  if (loading || access.status === "pending") {
    return <div className="p-6">{t("activityPlayer.loadingActivity")}</div>;
  }

  if (!module || !activity) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="text-lg font-semibold">
              {t("activityPlayer.notFound")}
            </div>
            <Button
              onClick={() =>
                navigate(slug ? `/student/modules/${slug}` : "/student/modules")
              }
            >
              {t("activityPlayer.backToModule")}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // The play is registered by a passive effect, one commit after the activity
  // first resolves. Until then keep the loading state: a control rendered in
  // that gap would drop its click at the `play` guard in `handleComplete`.
  if (startedActivityId !== String(activity.id)) {
    return <div className="p-6">{t("activityPlayer.loadingActivity")}</div>;
  }

  // INFO: story + quiz
  if (activity.kind === "INFO") {
    const questions = infoQuestions;

    if (
      bandedContent?.type !== "story_quiz" ||
      (slides.length === 0 && !isQuizOnly)
    ) {
      // fallback display
      const text = resolveText(
        t,
        content?.text ?? activity.content,
        activity.content,
      );
      return (
        <div className="p-6 max-w-2xl mx-auto space-y-4">
          <ActivityHeader title={activity.title} visualKey="story" />
          <Card>
            <CardContent className="p-6 space-y-4">
              {/* Reading-comfort treatment for legacy free-text activities:
                  larger size, relaxed leading, capped line length. */}
              <div className="text-lg leading-relaxed max-w-prose text-gray-700 whitespace-pre-wrap">
                {text}
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => navigate(`/student/modules/${slug}`)}
                  variant="outline"
                  className="min-h-[44px]"
                >
                  {t("activityPlayer.back")}
                </Button>
                <Button
                  className="min-h-[44px] px-6"
                  onClick={() => handleComplete()}
                >
                  {t("activityPlayer.markComplete")}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    const current = slides[slideIndex];

    if (mode === "story" && !isQuizOnly) {
      return (
        <div className="p-6 max-w-3xl mx-auto space-y-4">
          <ActivityHeader
            title={activity.title}
            visualKey="story"
            subtitle={t("activityPlayer.slideOf", {
              current: Math.min(slideIndex + 1, slides.length),
              total: slides.length,
            })}
          />
          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              className="min-h-[44px]"
              onClick={() => navigate(`/student/modules/${slug}`)}
            >
              {t("activityPlayer.back")}
            </Button>
          </div>

          {/* Visual progress dots — pre-readers can't parse "Slide 2 of 5",
              but they can see filled vs hollow dots. Mirrors the dot pattern
              used by the Pathways welcome flow. */}
          <div
            className="flex items-center justify-center gap-1.5"
            aria-hidden="true"
          >
            {slides.map((s, i) => (
              <span
                key={s.id ?? i}
                className={`rounded-full transition-all duration-300 ${
                  i === slideIndex
                    ? "w-6 h-2.5 bg-brightboost-blue"
                    : i < slideIndex
                      ? "w-2.5 h-2.5 bg-brightboost-green"
                      : "w-2.5 h-2.5 bg-slate-200"
                }`}
              />
            ))}
          </div>

          <Card>
            <CardContent className="p-8 text-center min-h-[200px] flex flex-col items-center justify-center gap-6">
              {current.imageKey ? (
                <ActivityThumb
                  imageKey={current.imageKey}
                  variant="story"
                  className="h-24 w-24 rounded-2xl"
                />
              ) : current.icon ? (
                <div className="text-6xl" aria-hidden>
                  {current.icon}
                </div>
              ) : null}

              {/* text-2xl + relaxed leading: comfortable for developing
                  readers (K-2 band reads this surface most). Slides are
                  authored as 1-3 short sentences, so the larger size never
                  produces a text wall. */}
              <div className="text-2xl font-semibold leading-relaxed max-w-prose">
                {resolveText(t, current?.text)}
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-between">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  disabled={slideIndex === 0}
                  onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
                  aria-label={t("activityPlayer.prevSlide")}
                  className="min-h-[44px] px-5"
                >
                  {t("activityPlayer.back")}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t("activityPlayer.prevSlide")}</p>
              </TooltipContent>
            </Tooltip>

            {slideIndex < slides.length - 1 ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    onClick={() =>
                      setSlideIndex((i) => Math.min(slides.length - 1, i + 1))
                    }
                    aria-label={t("activityPlayer.nextSlide")}
                    className="min-h-[44px] px-6"
                  >
                    {t("activityPlayer.next")}{" "}
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{t("activityPlayer.nextSlide")}</p>
                </TooltipContent>
              </Tooltip>
            ) : (
              <Button
                onClick={() => {
                  freezeQuizVariant();
                  setMode("quiz");
                }}
                className="min-h-[44px] px-6"
              >
                {t("activityPlayer.startQuiz")}{" "}
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            )}
          </div>
        </div>
      );
    }

    // Quiz
    if (questions.length === 0) {
      return (
        <div className="p-6 max-w-3xl mx-auto space-y-4">
          <ActivityHeader
            title={activity.title}
            visualKey="quiz"
            subtitle={t("activityPlayer.quizSubtitle")}
          />
        </div>
      );
    }

    if (quizVariant === null) {
      return null;
    }

    if (quizVariant === "instant") {
      return (
        <K2InstructionPilot.Provider
          key={activity.id}
          value={
            gradeBand === "k2" && import.meta.env.VITE_K2_READ_ALOUD === "true"
          }
        >
          <K2InstantFeedbackQuiz
            title={activity.title}
            questions={questions}
            shuffleMap={shuffleMap}
            onComplete={(score) =>
              handleComplete({ score, total: questions.length })
            }
            trackContext={{ moduleSlug: slug, activityId, gradeBand }}
          />
        </K2InstructionPilot.Provider>
      );
    }

    return (
      <LegacyListQuiz
        title={activity.title}
        questions={questions}
        shuffleMap={shuffleMap}
        answers={answers}
        submitted={submitted}
        incorrectIds={incorrectIds}
        setAnswers={setAnswers}
        setSubmitted={setSubmitted}
        setIncorrectIds={setIncorrectIds}
        onComplete={(result) => handleComplete(result)}
        isQuizOnly={isQuizOnly}
        onBackToStory={() => setMode("story")}
        onBackToModule={() => navigate(`/student/modules/${slug}`)}
      />
    );
  }

  // INTERACT: mini-game
  if (activity.kind === "INTERACT") {
    const key = content?.gameKey;

    // Check registry first (covers new React games + old slug aliases)
    const RegistryGame = key ? GAME_COMPONENTS[key] : undefined;
    if (RegistryGame) {
      const gameConfig = { ...content, gradeBand };
      return (
        <div className="p-6">
          <Suspense fallback={<LoadingScreen />}>
            <K2InstructionPilot.Provider
              key={activity.id}
              value={
                gradeBand === "k2" &&
                import.meta.env.VITE_K2_READ_ALOUD === "true"
              }
            >
              <RegistryGame config={gameConfig} onComplete={handleComplete} />
            </K2InstructionPilot.Provider>
          </Suspense>
        </div>
      );
    }

    // Fallback for unsupported or legacy interact
    const text = resolveText(
      t,
      content?.text ?? activity.content,
      activity.content,
    );

    return (
      <div className="p-6 max-w-2xl mx-auto space-y-4">
        <ActivityHeader title={activity.title} visualKey="game" />
        <Card>
          <CardContent className="p-6 space-y-4">
            {/* Show text content if available */}
            <div className="text-lg leading-relaxed max-w-prose text-gray-700 whitespace-pre-wrap">
              {text}
            </div>

            <div className="flex gap-2">
              <Button
                onClick={() => navigate(`/student/modules/${slug}`)}
                variant="outline"
                className="min-h-[44px]"
              >
                {t("activityPlayer.back")}
              </Button>
              <Button
                className="min-h-[44px] px-6"
                onClick={() => handleComplete()}
              >
                {t("activityPlayer.markComplete")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="text-xl font-bold">
            {t("activityPlayer.unsupported")}
          </div>
          <Button
            onClick={() => navigate(`/student/modules/${slug}`)}
            variant="outline"
          >
            {t("activityPlayer.backToModule")}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
