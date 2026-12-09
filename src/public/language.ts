import { createContext, useContext } from "react";
import { changeLanguage } from "@/i18n";

// Outside public routes, the app keeps its normal four-language preference.
export const PublicLanguageChange = createContext<
  ((code: string) => void) | null
>(null);
export function useLanguageChange() {
  return useContext(PublicLanguageChange) ?? changeLanguage;
}
