import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLanguageChange } from "@/public/language";
import { SUPPORTED_LANGUAGES } from "@/i18n";

type LanguageToggleProps = {
  variant?: "light" | "dark" | "public";
  renderedLanguage?: string;
  /** Restrict the menu to languages a page is complete in (e.g. a game whose
   *  content ships en + es only) so no child-visible surface mixes languages.
   *  Defaults to every supported language. */
  languages?: readonly string[];
};

const LanguageToggle = ({
  variant = "light",
  languages,
  renderedLanguage,
}: LanguageToggleProps) => {
  const changeLanguage = useLanguageChange();
  const { i18n, t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => {
    const handler = () => setTick((t) => t + 1);
    i18n.on("languageChanged", handler);
    return () => {
      i18n.off("languageChanged", handler);
    };
  }, [i18n]);

  const currentLang = i18n.resolvedLanguage || i18n.language;
  const offered = languages
    ? SUPPORTED_LANGUAGES.filter((l) => languages.includes(l.code))
    : SUPPORTED_LANGUAGES;
  // When a page restricts the menu and the app language is not offered, the
  // page is rendering the first offered language — say so on the trigger.
  const currentLabel =
    (
      offered.find((l) => l.code === (renderedLanguage ?? currentLang)) ??
      offered[0]
    )?.label ?? "English";

  const triggerClass =
    variant === "public"
      ? "inline-flex min-h-[var(--bb-control-height)] items-center justify-center rounded-[var(--bb-radius-md)] border-2 border-[color:var(--bb-color-border-strong)] bg-white px-3 py-2 text-sm font-bold text-brightboost-navy transition-colors hover:border-brightboost-navy hover:bg-[color:var(--bb-color-accent-soft)]"
      : variant === "dark"
        ? "bg-slate-800 text-slate-100 hover:bg-slate-700 border border-slate-700 text-sm px-3 py-1 rounded focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-400 focus:ring-offset-slate-900 font-medium"
        : "bg-brightboost-yellow hover:bg-yellow-300 text-sm px-3 py-1 rounded focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-400 font-medium";

  const menuClass =
    variant === "dark"
      ? "absolute right-0 mt-1 bg-slate-900 border border-slate-700 rounded-lg shadow-lg z-50 min-w-[140px] py-1"
      : "absolute right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-50 min-w-[140px] py-1";

  const itemActive =
    variant === "dark"
      ? "font-bold text-indigo-300 bg-slate-800"
      : "font-bold text-brightboost-navy bg-slate-50";
  const itemIdle = variant === "dark" ? "text-slate-300" : "text-slate-700";
  const itemHover =
    variant === "dark" ? "hover:bg-slate-800" : "hover:bg-slate-50";

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className={triggerClass}
        aria-label={`${currentLabel}: ${t("common.changeLanguage", { defaultValue: "Change language" })}`}
        aria-expanded={open}
      >
        {variant === "public" ? (
          <>
            <span className="bb-lang-name">{currentLabel}</span>
            <span className="bb-lang-code">
              {(renderedLanguage ?? currentLang ?? "en")
                .slice(0, 2)
                .toUpperCase()}
            </span>
          </>
        ) : (
          currentLabel
        )}
      </button>
      {open && (
        <div className={menuClass}>
          {offered.map((lang) => (
            <button
              key={lang.code}
              onClick={() => {
                changeLanguage(lang.code);
                setOpen(false);
              }}
              className={`w-full text-left px-3 py-2 text-sm ${itemHover} ${
                currentLang === lang.code ? itemActive : itemIdle
              }`}
            >
              {lang.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default LanguageToggle;
