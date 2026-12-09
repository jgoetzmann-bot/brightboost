// src/pages/TermsOfService.tsx
import React from "react";
import { useTranslation } from "react-i18next";
import Link from "@/public/PublicLink";
import GameBackground from "../components/GameBackground";
import LanguageToggle from "../components/LanguageToggle";

const TermsOfService: React.FC = () => {
  const { t } = useTranslation();
  return (
    <GameBackground>
      <div className="min-h-screen flex flex-col items-center justify-center p-4 relative">
        <div className="absolute top-4 right-4 z-20">
          <LanguageToggle />
        </div>
        <div className="game-card p-8 w-full max-w-2xl text-left">
          <h1 className="text-3xl font-bold text-brightboost-navy mb-2">
            {t("landing.terms")}
          </h1>
          <p className="text-sm text-brightboost-navy/60 mb-6">
            {t("publicLegal.updated")}
          </p>

          <div className="space-y-6 text-sm leading-relaxed text-brightboost-navy">
            <section>
              <h2 className="text-lg font-semibold mb-2">
                {t("publicLegal.educationTitle")}
              </h2>
              <p>{t("publicLegal.education")}</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-2">
                {t("publicLegal.accountTitle")}
              </h2>
              <p>{t("publicLegal.account")}</p>
              <p className="mt-2">{t("publicLegal.sharing")}</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-2">
                {t("publicLegal.ownershipTitle")}
              </h2>
              <p>{t("publicLegal.ownership")}</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-2">
                {t("publicLegal.liabilityTitle")}
              </h2>
              <p>{t("publicLegal.liability")}</p>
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

export default TermsOfService;
