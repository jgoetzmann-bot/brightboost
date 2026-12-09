// src/pages/PrivacyPolicy.tsx
import React from "react";
import Link from "@/public/PublicLink";
import { useTranslation } from "react-i18next";
import GameBackground from "../components/GameBackground";
import LanguageToggle from "../components/LanguageToggle";

const PrivacyPolicy: React.FC = () => {
  const { t } = useTranslation();
  return (
    <GameBackground>
      <div className="min-h-screen flex flex-col items-center justify-center p-4 relative">
        <div className="absolute top-4 right-4 z-20">
          <LanguageToggle />
        </div>
        <div className="game-card p-8 w-full max-w-2xl text-left">
          <h1 className="text-3xl font-bold text-brightboost-navy mb-2">
            {t("landing.privacy")}
          </h1>
          <p className="text-sm text-brightboost-navy/60 mb-6">
            {t("publicLegal.updated")}
          </p>

          <div className="space-y-6 text-sm leading-relaxed text-brightboost-navy">
            <section>
              <h2 className="text-lg font-semibold mb-2">
                {t("publicLegal.dataTitle")}
              </h2>
              <p>{t("publicLegal.dataIntro")}</p>
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>{t("publicLegal.registration")}</li>
                <li>{t("publicLegal.progress")}</li>
                <li>{t("publicLegal.enrollment")}</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-2">
                {t("publicLegal.useTitle")}
              </h2>
              <p>{t("privacy.usage")}</p>
            </section>

            <section aria-labelledby="analytics-providers-heading">
              <h2
                id="analytics-providers-heading"
                className="text-lg font-semibold mb-2"
              >
                {t("privacy.analytics.title")}
              </h2>
              <p>{t("privacy.analytics.posthog")}</p>
              <p className="mt-2">{t("privacy.analytics.fonts")}</p>
              <p className="mt-2">{t("privacy.analytics.cloudflare")}</p>
              <p className="mt-2">{t("privacy.analytics.requests")}</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-2">
                {t("publicLegal.retentionTitle")}
              </h2>
              <p>{t("publicLegal.retention")}</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-2">
                {t("publicLegal.coppaTitle")}
              </h2>
              <p>{t("publicLegal.coppa")}</p>
              <p className="mt-2">{t("publicLegal.schools")}</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-2">
                {t("publicLegal.contactTitle")}
              </h2>
              <p>{t("publicLegal.contact")}</p>
              <p className="mt-2 font-medium">
                Bright Bots Initiative
                <br />
                {t("publicLegal.email")}: nwalker@brightbotsint.com
              </p>
            </section>
          </div>

          <div className="mt-8 text-center">
            <Link to="/" className="game-button inline-block">
              {t("notFound.backToHome")}
            </Link>
          </div>
        </div>
      </div>
    </GameBackground>
  );
};

export default PrivacyPolicy;
