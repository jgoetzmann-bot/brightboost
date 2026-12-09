import { useTranslation } from "react-i18next";
import type { PublicEntryLanguage } from "@/public/pages";

export { PUBLIC_ENTRY_LANGUAGES, PUBLIC_SITE_ORIGIN } from "@/public/pages";
export type { PublicEntryLanguage } from "@/public/pages";

/** The language the page is rendering, not the one the visitor prefers. */
export function useRenderedLanguage(): PublicEntryLanguage {
  const { i18n } = useTranslation();
  const raw = (i18n.resolvedLanguage || i18n.language || "en").toLowerCase();
  return raw.startsWith("es") ? "es" : "en";
}

/**
 * The dominant action. The pressed-depth drop is the shipped `.button-shadow`
 * idiom (`src/App.css`) expressed with the navy-deep step so it stays visible
 * against the navy fill; the collapse is instantaneous, so it is a press
 * affordance rather than motion.
 */
export const PUBLIC_ACTION_PRIMARY =
  "bb-public-action inline-flex min-h-[var(--bb-control-height-lg)] items-center justify-center rounded-[var(--bb-radius-md)] border-2 border-brightboost-navy bg-brightboost-navy px-6 py-2 text-base font-bold text-white shadow-[0_4px_0_var(--bb-navy-deep)] transition-colors hover:bg-[color:var(--bb-navy-deep)] active:translate-y-[3px] active:shadow-[0_1px_0_var(--bb-navy-deep)]";

/** The alternative action: same size, obviously not the dominant one. */
export const PUBLIC_ACTION_SECONDARY =
  "bb-public-action inline-flex min-h-[var(--bb-control-height-lg)] items-center justify-center rounded-[var(--bb-radius-md)] border-2 border-[color:var(--bb-color-border-strong)] bg-white px-6 py-2 text-base font-bold text-brightboost-navy transition-colors hover:border-brightboost-navy hover:bg-[color:var(--bb-color-accent-soft)]";

/** A text-weight action that still holds a 44px hit area. */
export const PUBLIC_ACTION_QUIET =
  "bb-public-action inline-flex min-h-[var(--bb-control-height)] items-center justify-center rounded-[var(--bb-radius-md)] px-3 py-2 text-base font-semibold text-[color:var(--bb-blue-deep)] underline underline-offset-[3px] transition-colors hover:bg-[color:var(--bb-color-accent-soft)] hover:text-brightboost-navy";

/**
 * The entry band. Inline rather than a Tailwind arbitrary value because that
 * is how the shipped homepage hero paints its gradient (`src/pages/Index.tsx`).
 */
export const PUBLIC_SKY_BAND = {
  background:
    "linear-gradient(180deg, var(--bb-color-sky) 0%, var(--bb-color-sky-soft) 60%, #ffffff 100%)",
} as const;
