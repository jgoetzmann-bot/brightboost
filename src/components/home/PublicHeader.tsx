/** The public header keeps language and sign-in controls visible on small screens. */
import { Gamepad2, GraduationCap, House } from "lucide-react";
import Link from "@/public/PublicLink";
import { useTranslation } from "react-i18next";
import LanguageToggle from "@/components/LanguageToggle";

const MASCOT_SRC = "/mascots/bright-bot-character.png";

export interface PublicHeaderProps {
  /**
   * Accessible name for the nav landmark. Defaults to the shipped homepage
   * convention (`nav[aria-label="Homepage"]`); a page that is not the homepage
   * passes its own.
   */
  label?: string;
  homeLinks?: boolean;
  /**
   * The language the page is actually rendering, when that can differ from the
   * app language. Passed straight to `LanguageToggle` so the control names
   * what the reader is looking at without changing their saved preference.
   */
  renderedLanguage?: string;
}

const PublicHeader = ({
  label,
  renderedLanguage,
  homeLinks,
}: PublicHeaderProps) => {
  const { t } = useTranslation();

  return (
    <nav
      className="bb-public-nav sticky top-0 z-20 border-b border-[color:var(--bb-color-border)] bg-white/95 backdrop-blur"
      aria-label={label ?? t("publicChrome.nav.homepageLabel")}
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-1.5 px-5 py-1.5 sm:gap-3 sm:px-6">
        <div className="flex min-h-[var(--bb-control-height)] items-center gap-2">
          <img
            className="bb-brand-mark h-9 w-9 flex-none"
            src={MASCOT_SRC}
            alt=""
            aria-hidden="true"
            width={36}
            height={36}
            decoding="async"
          />
          <Link
            to="/"
            className="-mx-0.5 inline-flex min-h-[var(--bb-control-height)] items-center whitespace-nowrap px-0.5 text-base font-extrabold tracking-tight text-brightboost-navy sm:-mx-2 sm:px-2 sm:text-lg"
          >
            {t("publicChrome.nav.brand")}
          </Link>
        </div>
        {homeLinks && (
          <div className="bb-destinations">
            <a href="#games">
              <Gamepad2 aria-hidden="true" />
              {t("arcade.games")}
            </a>
            <Link to="/for-teachers">
              <GraduationCap aria-hidden="true" />
              {t("home.adults.teacherTitle")}
            </Link>
            <Link to="/for-families">
              <House aria-hidden="true" />
              {t("home.adults.familyTitle")}
            </Link>
          </div>
        )}
        <div className="flex min-h-[var(--bb-control-height)] flex-wrap items-center justify-end gap-1.5 sm:gap-3">
          <LanguageToggle
            variant="public"
            renderedLanguage={renderedLanguage}
          />
          <Link
            to="/student-login"
            className="button-shadow inline-flex min-h-[var(--bb-control-height)] items-center justify-center whitespace-nowrap rounded-[var(--bb-radius-md)] bg-brightboost-navy px-2.5 py-2 text-sm font-extrabold text-white hover:brightness-110 active:translate-y-[3px] sm:px-4"
          >
            {t("publicChrome.nav.signIn")}
          </Link>
        </div>
      </div>
    </nav>
  );
};

export default PublicHeader;
