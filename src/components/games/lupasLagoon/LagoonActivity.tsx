import { lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useSpecialty } from "@/contexts/SpecialtyContext";
import { Button } from "@/components/ui/button";
import type { ActivityFinishResult } from "../gameRegistry";
import type { GameResult } from "../shared/GameShell";

const LupasLagoon = lazy(() => import("./LupasLagoon"));

/** Classroom entry. Opens only for a Quantum learner who has finished Qubit Cove. */
export default function LagoonActivity({
  config,
  onComplete,
}: {
  config?: { gradeBand?: string };
  onComplete?: (r: GameResult) => ActivityFinishResult;
}) {
  const { user } = useAuth();
  const { data, status, refresh } = useSpecialty();
  const { t } = useTranslation();
  if (status === "loading")
    return <p role="status">{t("specialty.loading")}</p>;
  if (status === "error")
    return (
      <div role="alert">
        <p>{t("specialty.loadError")}</p>
        <Button onClick={refresh}>{t("specialty.retry")}</Button>
      </div>
    );
  if (
    !user ||
    user.role.toLowerCase() !== "student" ||
    !data?.unlocked ||
    data.specialty !== "QUANTUM" ||
    !data.qubitCoveCompleted ||
    !onComplete
  )
    return (
      <p>
        <Link to="/student/specialty">
          {t(
            !data?.unlocked
              ? "specialty.locked"
              : data.specialty !== "QUANTUM"
                ? "specialty.qubitCove.gameLocked"
                : "specialty.lagoon.locked",
          )}
        </Link>
      </p>
    );
  return (
    <Suspense fallback={<p role="status">{t("specialty.loading")}</p>}>
      <LupasLagoon
        scope={"student:" + user.id}
        band={config?.gradeBand === "g3_5" ? "g3_5" : "k2"}
        onComplete={onComplete}
      />
    </Suspense>
  );
}
