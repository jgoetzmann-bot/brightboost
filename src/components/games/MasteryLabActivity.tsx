import { lazy, useCallback, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/AuthContext";
import { getGradeBand } from "./gradeBandContent";
import type { GameResult } from "./shared/GameShell";
import type { ActivityFinishResult } from "./gameRegistry";

const Waterworks = lazy(() => import("../waterworks/WaterworksGame"));
const BiomeBuddy = lazy(() => import("../biomeBuddy/BiomeBuddyGame"));
type Kind = "waterworks" | "biome_buddy";
type ActivityProps = {
  config?: unknown;
  onComplete?: (result: GameResult) => ActivityFinishResult;
};

// The public workshops keep their original local keys. In a classroom even
// two learners using the same tablet get separate drafts and galleries.
export function studentLabStorage(studentId: string, band: string) {
  try {
    const local = window.localStorage;
    const prefix =
      "mastery:" + encodeURIComponent(studentId) + ":" + band + ":";
    return {
      getItem: (key: string) => local.getItem(prefix + key),
      setItem: (key: string, value: string) =>
        local.setItem(prefix + key, value),
      removeItem: (key: string) => local.removeItem(prefix + key),
    };
  } catch {
    return null;
  }
}

function LabSession({
  kind,
  studentId,
  band,
  onComplete,
}: Pick<ActivityProps, "onComplete"> & {
  kind: Kind;
  studentId: string;
  band: "k2" | "g35";
}) {
  const { t } = useTranslation();
  const storage = useMemo(
    () => studentLabStorage(studentId, band),
    [studentId, band],
  );
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const pending = useRef(false);
  const markReady = useCallback(() => setReady(true), []);
  const finish = async () => {
    if (!ready || pending.current || !onComplete) return;
    pending.current = true;
    setSaving(true);
    setFailed(false);
    try {
      const saved = await onComplete({
        gameKey: kind,
        score: 1,
        total: 1,
        roundsCompleted: 1,
        streakMax: 0,
      });
      if (saved !== false) return;
    } catch {
      /* A failed save leaves the earned milestone available for retry. */
    }
    pending.current = false;
    setSaving(false);
    setFailed(true);
  };
  const Game = kind === "waterworks" ? Waterworks : BiomeBuddy;
  return (
    <section>
      <div className="mb-4 rounded-xl bg-blue-50 p-4">
        <p role="status">
          {ready
            ? t("masteryLab.ready")
            : kind === "waterworks"
              ? t("masteryLab.waterGoal")
              : t("masteryLab.buddyGoal")}
        </p>
        {ready && (
          <button
            type="button"
            onClick={finish}
            disabled={saving}
            className="mt-2 min-h-12 rounded-lg bg-blue-700 px-5 py-2 font-bold text-white"
          >
            {t("masteryLab.finish")}
          </button>
        )}
        {failed && <p role="alert">{t("activity.saveError")}</p>}
      </div>
      <div className={kind === "waterworks" ? "ww-page" : "bb-page"}>
        <Game storage={storage} classBand={band} onMilestone={markReady} />
      </div>
    </section>
  );
}

function Activity({
  kind,
  config,
  onComplete,
}: ActivityProps & { kind: Kind }) {
  const { user } = useAuth();
  const band = getGradeBand(config) === "g3_5" ? "g35" : "k2";
  return user ? (
    <LabSession
      key={JSON.stringify([kind, user.id, band])}
      kind={kind}
      studentId={user.id}
      band={band}
      onComplete={onComplete}
    />
  ) : null;
}

export function WaterworksActivity(props: ActivityProps) {
  return <Activity kind="waterworks" {...props} />;
}
export function BiomeBuddyActivity(props: ActivityProps) {
  return <Activity kind="biome_buddy" {...props} />;
}
