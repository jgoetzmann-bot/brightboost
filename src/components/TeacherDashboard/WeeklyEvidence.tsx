import { useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { api, type WeeklyEvidenceSummary } from "@/services/api";
import { withRequestDeadline } from "@/lib/requestDeadline";

export default function WeeklyEvidence({
  courses,
}: {
  courses: { id: string | number; title: string }[];
}) {
  const { t } = useTranslation();
  const labelId = useId();
  const [choice, setChoice] = useState("");
  const course = courses.find((c) => String(c.id) === choice) ?? courses[0];
  if (!course) return null;
  return (
    <section
      className="mx-6 mt-6 space-y-3 rounded-xl border bg-white p-5 shadow-sm"
      aria-labelledby={labelId}
    >
      <h2 id={labelId} className="text-xl font-bold text-brightboost-navy">
        {t("weeklyEvidence.title")}
      </h2>
      <label className="inline-flex flex-wrap items-center gap-2 text-sm font-semibold">
        {t("weeklyEvidence.class")}
        <select
          value={String(course.id)}
          onChange={(e) => setChoice(e.target.value)}
          className="min-h-[44px] rounded border px-2"
        >
          {courses.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.title}
            </option>
          ))}
        </select>
      </label>
      <EvidenceCounts key={course.id} courseId={String(course.id)} />
    </section>
  );
}

function EvidenceCounts({ courseId }: { courseId: string }) {
  const { t } = useTranslation();
  const [version, retry] = useState(0);
  const [data, setData] = useState<WeeklyEvidenceSummary | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    withRequestDeadline(
      (signal) => api.getWeeklyEvidence(courseId, signal),
      controller.signal,
    )
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [courseId, version]);
  if (failed)
    return (
      <p role="alert">
        {t("weeklyEvidence.error")}{" "}
        <button
          type="button"
          className="min-h-[44px] font-semibold underline"
          onClick={() => retry((v) => v + 1)}
        >
          {t("common.tryAgain")}
        </button>
      </p>
    );
  if (!data) return <p role="status">{t("weeklyEvidence.loading")}</p>;
  if (!data.rosterSize) return <p>{t("weeklyEvidence.noRoster")}</p>;
  return (
    <>
      <dl className="grid gap-3 sm:grid-cols-3">
        <div>
          <dt>{t("weeklyEvidence.active")}</dt>
          <dd className="text-xl font-bold">{data.activeStudents}</dd>
        </div>
        <div>
          <dt>{t("weeklyEvidence.games")}</dt>
          <dd className="text-xl font-bold">{data.gameCompletions}</dd>
        </div>
        <div>
          <dt>{t("weeklyEvidence.participation")}</dt>
          <dd className="text-xl font-bold">
            {t("weeklyEvidence.share", {
              students: data.studentsWithGameFinish,
              roster: data.rosterSize,
              percent: Math.round(
                (100 * data.studentsWithGameFinish) / data.rosterSize,
              ),
            })}
          </dd>
        </div>
      </dl>
      <p className="text-sm text-slate-600">{t("weeklyEvidence.definition")}</p>
    </>
  );
}
