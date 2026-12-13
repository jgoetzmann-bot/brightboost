import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useSpecialty } from "@/contexts/SpecialtyContext";
import { Button } from "@/components/ui/button";
import type { ActivityFinishResult } from "../gameRegistry";
import type { GameResult } from "../shared/GameShell";
import LanternGrove from "./LanternGrove";
export default function LanternActivity({
  config,
  onComplete,
}: {
  config?: { gradeBand?: string };
  onComplete?: (r: GameResult) => ActivityFinishResult;
}) {
  const { user } = useAuth(),
    { data, status, refresh } = useSpecialty(),
    { t } = useTranslation();
  if (status === "loading")
    return <p role="status">{t("specialty.loading")}</p>;
  if (status === "error")
    return (
      <div role="alert">
        {t("specialty.loadError")}{" "}
        <Button onClick={refresh}>{t("specialty.retry")}</Button>
      </div>
    );
  if (
    !user ||
    user.role.toLowerCase() !== "student" ||
    !data?.unlocked ||
    data.specialty !== "AI" ||
    !data.sparbotsCompleted ||
    !onComplete
  )
    return <Link to="/student/specialty">{t("specialty.lantern.locked")}</Link>;
  return (
    <LanternGrove
      scope={"student:" + user.id}
      upper={config?.gradeBand === "g3_5"}
      onComplete={onComplete}
    />
  );
}
