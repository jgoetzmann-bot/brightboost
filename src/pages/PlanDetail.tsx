// src/pages/PlanDetail.tsx
//
// Free Access Plans detail pages: /plans/learner, /plans/classroom,
// /plans/organization. Public, short (one phone-scroll), each ending in a
// persona-routed CTA. Reached from the "Learn more" buttons on the homepage
// Free Access Plans section (src/pages/Index.tsx).
//
// Honesty rule: only promise features that exist TODAY. In particular we do NOT
// claim teachers can "assign modules" — that UI is a known gap.
//
import { useTranslation } from "react-i18next";
import { useEffect } from "react";
import { Navigate, useParams } from "react-router-dom";
import Link from "@/public/PublicLink";
import { ArrowLeft, Check } from "lucide-react";
import GameBackground from "../components/GameBackground";
import LanguageToggle from "../components/LanguageToggle";
import { track } from "@/lib/analytics";

const actions = {
  learner: {
    primary: { to: "/games/qubit-cove", cta: "try" },
    secondary: { to: "/signup", cta: "signup" },
  },
  classroom: {
    primary: { to: "/teacher/signup", cta: "teacher_signup" },
    secondary: { to: "/games/qubit-cove", cta: "try" },
  },
  organization: {
    primary: { to: "/teacher/signup", cta: "teacher_signup" },
    secondary: { to: "/feedback", cta: "contact" },
  },
};

export default function PlanDetail({ plan }: { plan?: string }) {
  const params = useParams();
  const { t } = useTranslation();
  const key = (plan ?? params.plan ?? "").toLowerCase();
  const content = Object.prototype.hasOwnProperty.call(actions, key)
    ? actions[key as keyof typeof actions]
    : undefined;
  const prefix = `publicPlans.${key}`;

  useEffect(() => {
    if (content) track({ kind: "plan_page_viewed", plan: key });
  }, [content, key]);

  // Unknown plan slug → send them home rather than a dead page.
  if (!content) return <Navigate to="/" replace />;

  return (
    <GameBackground>
      <div className="relative z-10 min-h-screen px-4 py-10">
        <div className="absolute top-4 right-4">
          <LanguageToggle />
        </div>
        <div className="mx-auto max-w-xl">
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brightboost-navy hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> {t("notFound.backToHome")}
          </Link>

          <div className="mt-4 rounded-[18px] border-2 border-[#46B1E6]/20 bg-white p-6 shadow-sm">
            <span className="inline-flex w-fit rounded-full bg-[#69D681]/25 px-3 py-1 text-xs font-bold text-brightboost-navy">
              {t("publicPlans.free")}
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-brightboost-navy">
              {t(`${prefix}.title`)}
            </h1>
            <p className="mt-1 font-medium text-brightboost-navy/80">
              {t(`${prefix}.tagline`)}
            </p>

            <ul className="mt-4 space-y-2">
              {["b1", "b2", "b3", "b4"].map((b) => (
                <li
                  key={b}
                  className="flex items-start gap-2 font-medium text-brightboost-navy/90"
                >
                  <Check className="mt-0.5 h-5 w-5 flex-shrink-0 text-[#69D681]" />
                  <span>{t(`${prefix}.${b}`)}</span>
                </li>
              ))}
            </ul>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link
                to={content.primary.to}
                onClick={() =>
                  track({
                    kind: "plan_cta_clicked",
                    plan: key,
                    cta: content.primary.cta,
                  })
                }
                className="inline-flex min-h-[44px] items-center justify-center rounded-[12px] bg-brightboost-navy px-5 py-2.5 text-sm font-extrabold text-white hover:brightness-110"
              >
                {t(`${prefix}.primary`)} →
              </Link>
              <Link
                to={content.secondary.to}
                onClick={() =>
                  track({
                    kind: "plan_cta_clicked",
                    plan: key,
                    cta: content.secondary.cta,
                  })
                }
                className="inline-flex min-h-[44px] items-center justify-center rounded-[12px] border-2 border-brightboost-navy px-5 py-2.5 text-sm font-extrabold text-brightboost-navy hover:bg-brightboost-navy/5"
              >
                {t(`${prefix}.secondary`)}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </GameBackground>
  );
}
