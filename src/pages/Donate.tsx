import { useTranslation } from "react-i18next";
import PublicHeader from "@/components/home/PublicHeader";
import PublicFooter from "@/components/home/PublicFooter";
import {
  PUBLIC_ACTION_PRIMARY,
  PUBLIC_SKY_BAND,
  useRenderedLanguage,
} from "@/components/home/publicEntry";
import { GOAL_CENTS, useDonationCampaign } from "@/hooks/useDonationCampaign";
import { track } from "@/lib/analytics";
import "@/styles/public-entry.css";

const Donate = () => {
  const { t } = useTranslation();
  const lang = useRenderedLanguage();
  const { checkoutUrl, raisedCents, openingOnly } = useDonationCampaign();

  const locale = lang === "es" ? "es-US" : "en-US";
  const dollars = (cents: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    }).format(cents / 100);
  const funded = new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 1,
  }).format(raisedCents / GOAL_CENTS);
  const raised = dollars(raisedCents);
  const goal = dollars(GOAL_CENTS);
  const summary = t("donatePage.progressText", { raised, goal });

  return (
    <div className="bb-public flex min-h-screen flex-col bg-white text-[color:var(--bb-color-text)]">
      <PublicHeader label={t("donatePage.nav.label")} renderedLanguage={lang} />
      <main className="flex-1">
        <section style={PUBLIC_SKY_BAND}>
          <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 sm:px-6 md:grid-cols-2 md:items-center md:gap-12 md:py-20">
            <div>
              <h1 className="max-w-[20ch] text-[clamp(1.875rem,4vw,2.75rem)] font-extrabold leading-tight tracking-[-0.01em]">
                {t("donatePage.title")}
              </h1>
              <p className="mt-4 max-w-[48ch] text-lg leading-relaxed">
                {t("donatePage.mission")}
              </p>
              <p className="mt-3 max-w-[48ch] leading-relaxed">
                {t("donatePage.nonprofit")}
              </p>
            </div>
            <section
              aria-labelledby="campaign-heading"
              className="rounded-[var(--bb-radius-lg)] border border-[color:var(--bb-color-border-strong)] bg-white p-5 shadow-sm sm:p-7"
            >
              <h2 id="campaign-heading" className="text-lg font-bold">
                {t("donatePage.campaignHeading")}
              </h2>
              <p className="mt-3 flex flex-wrap items-baseline gap-x-2 text-brightboost-navy">
                <strong className="text-4xl font-extrabold tabular-nums">
                  {raised}
                </strong>
                <span>{t("donatePage.ofGoal", { goal })}</span>
              </p>
              <progress
                className="bb-donation-progress mt-4"
                max={GOAL_CENTS}
                value={Math.min(raisedCents, GOAL_CENTS)}
                aria-labelledby="campaign-heading"
                aria-valuetext={summary}
              />
              <div className="mt-2 flex flex-wrap justify-between gap-x-3 gap-y-1 text-sm font-semibold">
                <span>{t("donatePage.funded", { percent: funded })}</span>
                <span>
                  {raisedCents >= GOAL_CENTS
                    ? t("donatePage.goalMet")
                    : t("donatePage.remaining", {
                        amount: dollars(GOAL_CENTS - raisedCents),
                      })}
                </span>
              </div>
              {openingOnly && (
                <p className="mt-2 text-sm text-[color:var(--bb-color-text-muted)]">
                  {t("donatePage.opening")}
                </p>
              )}
              <div className="mt-6">
                {checkoutUrl ? (
                  <a
                    href={checkoutUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={PUBLIC_ACTION_PRIMARY}
                    onClick={() => track({ kind: "donation_clicked" })}
                  >
                    {t("donatePage.donateCta")}
                  </a>
                ) : (
                  <a
                    href="mailto:info@brightbotsint.org"
                    className={PUBLIC_ACTION_PRIMARY}
                  >
                    {t("donatePage.contact")}
                  </a>
                )}
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[color:var(--bb-color-text-muted)]">
                {t("donatePage.optional")}
              </p>
            </section>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
};

export default Donate;
