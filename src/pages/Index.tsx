/** Public games, a guide to both grade bands, and separate classroom and family paths. */
import {
  ArrowDown,
  Atom,
  Check,
  Gamepad2,
  Sparkles,
  Trees,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Link from "@/public/PublicLink";
import { useTranslation } from "react-i18next";
import { publicPath } from "@/public/pages";
import PublicHeader from "@/components/home/PublicHeader";
import PublicFooter from "@/components/home/PublicFooter";
import { DemoStage, GameLevels } from "@/components/home/DemoStage";
import {
  featuredGames,
  type FeaturedGame,
  type DemoBand,
} from "@/public/featuredGames";
import RolePanel from "@/components/home/RolePanel";
import {
  PUBLIC_ACTION_QUIET,
  useRenderedLanguage,
} from "@/components/home/publicEntry";
import { track } from "@/lib/analytics";
import "@/styles/public-entry.css";
import "@/styles/arcade.css";

/**
 * The legacy one-shot handoff the deleted `HomeSectionRedirect` used to write.
 * `/donate` and `/feedback` are real pages now, so a stored value can only
 * come from a tab opened before this change; it is read once, cleared
 * immediately, and acted on only for the exact values below.
 */
const LEGACY_KEY = "bb-home-scroll";
const LEGACY_DONATION = "donation";
const LEGACY_FEEDBACK = "feedback";

/**
 * Fragments this page scrolls to itself. A browser only scrolls to a fragment
 * that exists in the document it just parsed, and this document is empty until
 * React renders — so on a direct load of `/#plans` or `/#for-adults` the
 * browser finds nothing and the page opens at the top. Both are handled here.
 */
const SCROLL_TARGETS = ["plans", "for-adults", "games"] as const;

const PLANS = [
  { slug: "learner", key: "home.adults.planLearner" },
  { slug: "classroom", key: "home.adults.planClassroom" },
  { slug: "organization", key: "home.adults.planOrganization" },
] as const;

const Index = () => {
  const [demoBand, setDemoBand] = useState<DemoBand>("k2");
  const [game, setGame] = useState<FeaturedGame>(featuredGames[0]);
  const { t } = useTranslation();
  const lang = useRenderedLanguage();
  const navigate = useNavigate();
  const { hash } = useLocation();

  useEffect(() => {
    track({ kind: "homepage_viewed" });
  }, []);

  /* ---- Fragment and one-shot storage handling ------------------------------
   *
   * Two jobs: `/#donation` and `/#feedback` used to be homepage sections and
   * are pages now, so they redirect; `#plans` and `#for-adults` are anchors in
   * this document, which the browser cannot reach on a direct load because the
   * document is empty until React renders.
   *
   * Three rules keep it from looping: it runs ONCE per mount (never on a later
   * client navigation, never on a hash change), the stored value is removed
   * before it is acted on, and only the exact values above do anything at all.
   * Every other value — and every other hash — is left alone.
   *
   * The scroll itself gets three bounded follow-ups, and no more. A scroll
   * computed on the first frame is computed against a layout that is not final:
   * the web font swaps in, the text above the target reflows, and the demo
   * panel's reserved box is replaced by the slightly taller briefing. So the
   * same `scrollIntoView` runs again when `document.fonts.ready` resolves,
   * again on `load` if the document has not finished loading, and once more
   * when the panel reports that the game is on screen. Each fires at most once
   * and is then finished — no MutationObserver, no ResizeObserver, no polling,
   * no timeout. The jump is instant (see `settleLegacyTarget`).
   * `scroll-margin-top` on the targets
   * (`src/styles/public-entry.css`) keeps the result clear of the sticky
   * header. */
  const legacyHandled = useRef(false);
  /** The landing this mount owes, if any, and the two one-shot latches that
   *  keep the after-the-demo correction to exactly one run. */
  const legacyTarget = useRef<string | null>(null);
  const demoReady = useRef(false);
  const readySettled = useRef(false);

  /**
   * `behavior: "auto"`, always. A smooth programmatic scroll is an animation,
   * and Chromium cancels it when the layout changes underneath — which is
   * exactly what the lazy demo panel does a few hundred milliseconds in, so a
   * `/#plans` load could finish at 7px instead of the document end. An instant
   * jump is also what a native fragment navigation does, and what reduced
   * motion was already getting.
   */
  const settleLegacyTarget = useCallback(() => {
    const target = legacyTarget.current;
    if (!target) return;
    // `?.` and nothing else: after an unmount the element is gone and this is
    // a no-op, which is why no follow-up needs tearing down.
    document
      .getElementById(target)
      ?.scrollIntoView({ behavior: "auto", block: "start" });
  }, []);

  /**
   * The demo panel reserves its box before the game arrives, and the real
   * briefing is a few pixels taller than the reservation — enough to leave a
   * landing computed before the swap slightly short. This re-runs the same
   * settle once, and only when this mount actually owed a landing.
   */
  const settleAfterDemoReady = useCallback(() => {
    if (readySettled.current) return;
    if (!demoReady.current || !legacyTarget.current) return;
    readySettled.current = true;
    settleLegacyTarget();
  }, [settleLegacyTarget]);

  const handleDemoReady = useCallback(() => {
    demoReady.current = true;
    settleAfterDemoReady();
  }, [settleAfterDemoReady]);

  useEffect(() => {
    if (legacyHandled.current) return;
    legacyHandled.current = true;

    let stored: string | null = null;
    try {
      stored = sessionStorage.getItem(LEGACY_KEY);
      if (stored !== null) sessionStorage.removeItem(LEGACY_KEY);
    } catch {
      stored = null;
    }

    const target = stored ?? (hash ? hash.replace(/^#/, "") : null);
    if (target === LEGACY_DONATION) {
      navigate(publicPath("/donate", lang), { replace: true });
      return;
    }
    if (target === LEGACY_FEEDBACK) {
      navigate(publicPath("/feedback", lang), { replace: true });
      return;
    }
    if (
      target !== null &&
      (SCROLL_TARGETS as readonly string[]).includes(target)
    ) {
      legacyTarget.current = target;
      const settle = settleLegacyTarget;

      requestAnimationFrame(settle);

      const fonts: { ready?: Promise<unknown> } | undefined = document.fonts;
      if (fonts?.ready) void fonts.ready.then(settle, () => {});
      // A guard for the case where this component mounts BEFORE the document
      // finishes loading, not a fix for anything on this page: `!== "complete"`
      // rather than `=== "loading"` because by the time an effect runs the
      // document is usually already `"interactive"`, and testing for
      // `"loading"` would attach the listener essentially never.
      //
      // In THIS app it does not fire at all. `src/main.tsx` renders inside
      // `import("./i18n").then(...)`, so React mounts after `load` (measured on
      // the release build: `load` at 81-145ms, first `#root` child at
      // 88-163ms) and `readyState` is already `"complete"` here. The reload
      // that used to land 104px short was a geometry problem in the hero
      // screenshot (gone now; the demo panel reserves its box before the game
      // chunk arrives) — not a missing `load` listener.
      if (document.readyState !== "complete") {
        window.addEventListener("load", settle, { once: true });
      }

      // The panel usually reports ready long after this effect; when it has
      // already done so, the correction belongs here instead. Either way it
      // runs at most once.
      settleAfterDemoReady();
    }
    // Anything else is ignored.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className="bb-public bb-arcade flex min-h-screen flex-col bg-white"
      data-world={game.id}
    >
      <PublicHeader renderedLanguage={lang} homeLinks />
      <main className="flex-1">
        <section id="hero" aria-labelledby="hero-heading">
          <div className="bb-playground">
            <div className="bb-intro" lang={lang}>
              <p className="bb-kicker">
                <Gamepad2 size={23} aria-hidden="true" />
                {t("arcade.badge")}
              </p>
              <h1 id="hero-heading">
                <span>{t("home.h1First")}</span>{" "}
                <span>{t("home.h1Second")}</span>
              </h1>
              <p className="bb-mission" aria-live="polite">
                {t(
                  "arcade." +
                    game.id +
                    (demoBand === "k2" ? ".hero" : ".challenge"),
                )}
              </p>
              <div className="bb-choose">
                <p>{t("arcade.choose")}</p>
                <span>
                  <Check size={16} aria-hidden="true" />
                  {t("arcade.noSignup")}
                </span>
              </div>
              <div
                className="bb-choices"
                role="group"
                aria-label={t("arcade.choose")}
              >
                {featuredGames.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-world={item.id}
                    aria-pressed={game === item}
                    onClick={() => setGame(item)}
                  >
                    <span className="bb-portrait" aria-hidden="true" />
                    <span>
                      {t(item.name)}
                      <small>{t("arcade." + item.id + ".subject")}</small>
                    </span>
                    {game === item && (
                      <span className="bb-picked">
                        <Check size={14} strokeWidth={4} aria-hidden="true" />
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
            <div className="bb-console">
              <DemoStage
                game={game}
                band={demoBand}
                onReady={handleDemoReady}
                onChange={setDemoBand}
              />
              <div className="bb-shortcuts">
                <details className="bb-disclosure">
                  <summary>{t("home.howItWorks.summary")}</summary>
                  <ul>
                    <li>
                      {t(
                        game.id === "cove" && demoBand === "k2"
                          ? "home.howItWorks.point1"
                          : "arcade." + game.id + "." + demoBand,
                      )}
                    </li>
                    <li>{t("home.howItWorks.point2")}</li>
                    <li>{t("home.howItWorks.point3")}</li>
                  </ul>
                </details>
                <a href="#for-adults">
                  {t("home.secondaryCta")}{" "}
                  <ArrowDown size={17} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="bb-guides" id="games" aria-labelledby="game-guides">
          <p className="bb-mantra">
            <Sparkles aria-hidden="true" size={19} />
            {t("home.displayLine")}
          </p>
          <h2 id="game-guides">{t("arcade.guides")}</h2>
          <p>{t("arcade.guideIntro")}</p>
          <div className="bb-books">
            {featuredGames.map((item) => {
              const Icon = item.id === "cove" ? Atom : Trees;
              return (
                <article key={item.id} data-world={item.id}>
                  <div className="bb-guide-title">
                    <Icon size={30} aria-hidden="true" />
                    <div>
                      <p className="bb-topic">
                        {t("arcade." + item.id + ".subject")}
                      </p>
                      <h3>
                        <Link to={item.path}>{t(item.name)}</Link>
                      </h3>
                    </div>
                  </div>
                  <GameLevels game={item} />
                </article>
              );
            })}
          </div>
        </section>

        <RolePanel />

        {/* ── Access · who it is for today, and the free plans ─────────── */}
        <section
          id="access"
          aria-labelledby="access-heading"
          className="mx-auto max-w-6xl px-5 py-10 sm:px-6"
        >
          <h2
            id="access-heading"
            className="text-2xl font-extrabold md:text-3xl"
          >
            {t("home.access.title")}
          </h2>
          <p className="mt-2 max-w-[62ch] leading-relaxed">
            {t("home.access.availability")}
          </p>

          <div
            aria-label={t("home.bands.heading")}
            className="mt-5 grid gap-3 sm:grid-cols-3"
          >
            {(["k2", "g35", "g68"] as const).map((band) => (
              <div
                key={band}
                className={
                  "bb-grade-card" + (band === "g68" ? " is-upcoming" : "")
                }
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="m-0 text-lg font-extrabold">
                    {t("home.bands." + band)}
                  </h3>
                  <span className="bb-grade-status">
                    {t(
                      band === "g68"
                        ? "home.bands.coming"
                        : "home.bands.available",
                    )}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed">
                  {t("home.bands." + band + "Description")}
                </p>
              </div>
            ))}
          </div>

          {/* The compact plans entry. `id="plans"` is also what the legacy
              `/#plans` fragment and the stored handoff scroll to. */}
          <div id="plans" className="mt-6">
            <h3 className="text-xl font-extrabold">
              {t("home.adults.plansTitle")}
            </h3>
            <p className="mt-1 max-w-[62ch] leading-relaxed">
              {t("home.adults.plansBody")}
            </p>
            <ul className="m-0 mt-1 flex list-none flex-wrap gap-x-4 p-0">
              {PLANS.map((plan) => (
                <li key={plan.slug}>
                  <Link
                    to={`/plans/${plan.slug}`}
                    className={PUBLIC_ACTION_QUIET}
                    onClick={() =>
                      track({ kind: "free_plan_clicked", plan: plan.slug })
                    }
                  >
                    {t(plan.key)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <PublicFooter giving />
    </div>
  );
};

export default Index;
