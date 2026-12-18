import { lazy, Suspense } from "react";
import { Experiment } from "../shared/Experiment";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { measureJump, type Tool, type IslandId } from "./model";

const JumpPlot = lazy(() => import("./JumpPlot"));
export function JumpLab() {
  const { t } = useTranslation();
  return (
    <Experiment title={t("vault.jumps")}>
      <Suspense fallback={null}>
        <JumpPlot />
      </Suspense>
    </Experiment>
  );
}
export default function FieldStudy({
  island,
  onDone,
}: {
  island: IslandId;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const [tests, setTests] = useState<
    Partial<Record<Tool, ReturnType<typeof measureJump>>>
  >({});
  const [wrong, setWrong] = useState(false);
  const metric = island === "meadow" || island === "canopy" ? "height" : "time";
  const tools = ["spring", "glide"] as const;
  return (
    <section className="biotrail-observation">
      <h2>{t("upperGames.trail.title")}</h2>
      <p>{t("upperGames.trail.controls")}</p>
      <div className="flex flex-wrap justify-center gap-2">
        {tools.map((tool) => (
          <button
            key={tool}
            className="biotrail-tool"
            disabled={!!tests[tool]}
            onClick={() =>
              setTests((old) => ({ ...old, [tool]: measureJump(tool) }))
            }
          >
            {t("upperGames.trail.test", {
              tool: t(`biotrail.tools.${tool}.name`),
            })}
          </button>
        ))}
      </div>
      <ul aria-live="polite">
        {tools.map((tool) => {
          const row = tests[tool];
          return (
            row && (
              <li key={tool}>
                {t("upperGames.trail.row", {
                  tool: t(`biotrail.tools.${tool}.name`),
                  ...row,
                })}
              </li>
            )
          );
        })}
      </ul>
      {tests.spring && tests.glide && <JumpLab />}
      {tests.spring && tests.glide && (
        <fieldset>
          <legend>{t(`upperGames.trail.${metric}`)}</legend>
          <div className="flex flex-wrap justify-center gap-2">
            {tools.map((tool) => (
              <button
                key={tool}
                className="biotrail-tool"
                onClick={() => {
                  const peer = tool === "spring" ? "glide" : "spring";
                  if (tests[tool]![metric] > tests[peer]![metric]) onDone();
                  else setWrong(true);
                }}
              >
                {t(`biotrail.tools.${tool}.name`)}
              </button>
            ))}
          </div>
          {wrong && <p role="status">{t("upperGames.trail.compare")}</p>}
        </fieldset>
      )}
    </section>
  );
}
