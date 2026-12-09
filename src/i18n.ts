import i18n from "i18next";
import { findPublicPage } from "./public/pages";
import { initReactI18next } from "react-i18next";
import enCommon from "./locales/en/common.json";
import esCommon from "./locales/es/common.json";
import enGreatWork from "./locales/en/greatWork.json";
import esGreatWork from "./locales/es/greatWork.json";
import enPathways from "./locales/en/pathways.json";
import esPathways from "./locales/es/pathways.json";

// Lazy-loaded locales (vi, zh-CN) are fetched on demand below.
// This keeps the main bundle lean for the common EN/ES case.
// Pathways content is merged into the same `translation` namespace so
// existing `useTranslation()` calls pick up `pathways.*` keys without
// extra namespace wiring. Missing translations in vi/zh-CN fall through
// to en via the fallbackLng config.

const LANGUAGE_KEY = "preferredLanguage";

/** Normalize locale aliases to our canonical keys. */
function normalizeLocale(code: string): string {
  const lc = code.toLowerCase().replace("_", "-");
  if (lc.startsWith("zh-hans") || lc === "zh") return "zh-CN";
  if (lc.startsWith("zh-cn")) return "zh-CN";
  if (lc.startsWith("vi")) return "vi";
  if (lc.startsWith("es")) return "es";
  return lc;
}

export function preferredLanguage() {
  try {
    return normalizeLocale(localStorage.getItem(LANGUAGE_KEY) || "en");
  } catch {
    return "en";
  }
}

const initialLang =
  (typeof window !== "undefined" &&
    findPublicPage(window.location.pathname)?.language) ||
  preferredLanguage();

i18n.use(initReactI18next).init({
  resources: {
    en: {
      translation: {
        ...enCommon,
        ...enPathways,
        games: { ...enCommon.games, greatWork: enGreatWork },
      },
    },
    es: {
      translation: {
        ...esCommon,
        ...esPathways,
        games: { ...esCommon.games, greatWork: esGreatWork },
      },
    },
    // vi and zh-CN added lazily below
  },
  lng: initialLang,
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

// Lazy-load vi and zh-CN bundles when first needed.
// Both common.json and pathways.json are merged into the single `translation`
// namespace so existing `useTranslation()` callers see all keys.
async function ensureLocaleLoaded(lng: string) {
  if (i18n.hasResourceBundle(lng, "translation")) return;
  try {
    if (lng === "vi") {
      const [common, pathways, greatWork] = await Promise.all([
        import("./locales/vi/common.json"),
        import("./locales/vi/pathways.json"),
        // TODO: translate Great Work from its documented English fallback.
        import("./locales/vi/greatWork.json"),
      ]);
      i18n.addResourceBundle(
        "vi",
        "translation",
        {
          ...common.default,
          ...pathways.default,
          games: { ...common.default.games, greatWork: greatWork.default },
        },
        true,
        true,
      );
    } else if (lng === "zh-CN") {
      const [common, pathways, greatWork] = await Promise.all([
        import("./locales/zh-CN/common.json"),
        import("./locales/zh-CN/pathways.json"),
        // TODO: translate Great Work from its documented English fallback.
        import("./locales/zh-CN/greatWork.json"),
      ]);
      i18n.addResourceBundle(
        "zh-CN",
        "translation",
        {
          ...common.default,
          ...pathways.default,
          games: { ...common.default.games, greatWork: greatWork.default },
        },
        true,
        true,
      );
    }
  } catch (e) {
    console.warn(`Failed to load locale ${lng}:`, e);
  }
}

// Pre-load initial language if it's one of the lazy ones
if (initialLang === "vi" || initialLang === "zh-CN") {
  ensureLocaleLoaded(initialLang);
}

// A slow app-only locale must not override a public URL visited while its
// dictionaries were downloading.
let lastLanguageRequest = 0;

export async function activateLanguage(lng: string) {
  const request = ++lastLanguageRequest;
  const canonical = normalizeLocale(lng);
  if (!i18n.hasResourceBundle(canonical, "translation"))
    await ensureLocaleLoaded(canonical);
  if (request === lastLanguageRequest && i18n.language !== canonical)
    await i18n.changeLanguage(canonical);
}

export function rememberLanguage(lng: string) {
  try {
    localStorage.setItem(LANGUAGE_KEY, normalizeLocale(lng));
  } catch {
    /* Language changes still work for this page without persistence. */
  }
}

export async function changeLanguage(lng: string) {
  rememberLanguage(lng);
  await activateLanguage(lng);
}

export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "vi", label: "Tiếng Việt" },
  { code: "zh-CN", label: "简体中文" },
] as const;

export default i18n;
