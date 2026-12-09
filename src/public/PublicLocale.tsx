import { useEffect, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { activateLanguage, rememberLanguage, preferredLanguage } from "@/i18n";
import { PublicLanguageChange } from "./language";
import { findPublicPage, publicPath } from "./pages";

export function PublicLocale({ children }: { children: ReactNode }) {
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();
  const match = findPublicPage(pathname);
  // The two published languages follow the URL. Other existing menu options
  // remain available when explicitly chosen for this history entry.
  const extra = state?.publicLocale;
  const language =
    match?.language === "en" && (extra === "vi" || extra === "zh-CN")
      ? (extra as string)
      : match?.language;
  useEffect(() => {
    const desired = language ?? preferredLanguage();
    void activateLanguage(desired);
  }, [language]);

  const select = (code: string) => {
    if (!match) return;
    rememberLanguage(code);
    navigate(
      publicPath(match.page.path, code === "es" ? "es" : "en") + search + hash,
      {
        state: { ...state, publicLocale: code },
      },
    );
  };
  return (
    <PublicLanguageChange.Provider value={match ? select : null}>
      {children}
    </PublicLanguageChange.Provider>
  );
}
