import { useState } from "react";
import { useTranslation } from "react-i18next";
import GreatWorkStudio from "@/components/games/greatWork/GreatWorkStudio";
import { createStudioShelf } from "@/components/games/greatWork/studioShelf";
import DemoErrorBoundary from "@/components/home/DemoErrorBoundary";
import { useRenderedLanguage } from "@/components/home/publicEntry";

export default function GreatWorkDemo() {
  const { t } = useTranslation();
  const lang = useRenderedLanguage();
  const [shelf] = useState(() => createStudioShelf({ mode: "guest" }));

  return (
    <DemoErrorBoundary
      fallback={<p role="alert">{t("home.demo.errorTitle", { lng: lang })}</p>}
    >
      <GreatWorkStudio shelf={shelf} guest />
    </DemoErrorBoundary>
  );
}
