import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useSpecialty } from "@/contexts/SpecialtyContext";
import { api, ApiError } from "@/services/api";
import type { Condition, Band } from "@shared/progression/reedlight";
import type {
  ReedlightCompletion,
  ActivityFinishResult,
} from "../gameRegistry";
import ReedlightGame from "./ReedlightGame";
export default function ReedlightActivity({
  onComplete,
}: {
  onComplete?: (r: ReedlightCompletion) => ActivityFinishResult;
}) {
  const { user } = useAuth(),
    { data, status, refresh } = useSpecialty(),
    { t } = useTranslation();
  const eligible =
    !!user &&
    user.role.toLowerCase() === "student" &&
    data?.specialty === "BIOTECH" &&
    data.unlocked &&
    data.biotrailCompleted;
  const studentId = user?.id;
  const [attempt, setAttempt] = useState(0),
    [load, setLoad] = useState<
      | { studentId: string; band: Band; conditions: Condition[] }
      | { studentId: string; error: string }
      | null
    >(null);
  useEffect(() => {
    if (!eligible || !studentId) return;
    const ctl = new AbortController();
    setLoad(null);
    api
      .getReedlightJournal(ctl.signal)
      .then((r) => {
        if (!ctl.signal.aborted)
          setLoad({
            studentId,
            band: r.gradeBand,
            conditions: r.completedConditions,
          });
      })
      .catch((e) => {
        if (!ctl.signal.aborted)
          setLoad({
            studentId,
            error:
              e instanceof ApiError && e.status === 403
                ? "enroll"
                : "loadError",
          });
      });
    return () => ctl.abort();
  }, [eligible, studentId, attempt]);
  if (status === "error")
    return (
      <div role="alert">
        {t("specialty.loadError")}{" "}
        <button onClick={refresh}>{t("specialty.retry")}</button>
      </div>
    );
  if (status === "loading")
    return <p role="status">{t("specialty.loading")}</p>;
  if (!eligible || !onComplete)
    return (
      <Link to="/student/specialty">{t("specialty.reedlight.locked")}</Link>
    );
  if (!load || load.studentId !== studentId)
    return <p role="status">{t("specialty.loading")}</p>;
  if ("error" in load)
    return (
      <div role="alert">
        {t("specialty.reedlight." + load.error)}{" "}
        <button onClick={() => setAttempt((a) => a + 1)}>
          {t("specialty.retry")}
        </button>
      </div>
    );
  return (
    <ReedlightGame
      key={studentId + ":" + load.band}
      band={load.band}
      scope={"student:" + studentId}
      completed={load.conditions}
      onReport={(report) =>
        onComplete({
          gameKey: "reedlight_expedition",
          reedlightBand: load.band,
          reedlightReport: report,
        })
      }
    />
  );
}
