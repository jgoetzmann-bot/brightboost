import { useState } from "react";
import { useTranslation } from "react-i18next";
import { evaluateClues, type Draft, type Floor } from "./model";
const answers = ["pose", "light", "tie"] as const;
type Answer = (typeof answers)[number];
export default function TestBench({
  draft,
  round,
  onDone,
  done,
}: {
  draft: Draft;
  round: number;
  onDone: () => void;
  done: boolean;
}) {
  const { t } = useTranslation();
  const [forecast, setForecast] = useState<Answer | null>(null);
  const [scores, setScores] = useState<ReturnType<typeof evaluateClues> | null>(
    null,
  );
  const [wrong, setWrong] = useState(false);
  const choice = (answer: Answer) => t(`upperGames.bot.choices.${answer}`);
  return (
    <section className="sparbots-panel">
      <h3>{t("upperGames.bot.title")}</h3>
      <p>{t("upperGames.bot.method")}</p>
      {done ? (
        <div role="status">
          <p>
            {t(
              "upperGames.bot.scores",
              scores ?? evaluateClues(draft.cards, draft.floor as Floor, round),
            )}
          </p>
          <p>{t("upperGames.bot.done")}</p>
        </div>
      ) : (
        <>
          <fieldset>
            <legend>{t("upperGames.bot.predict")}</legend>
            <div className="sparbots-actions">
              {answers.map((a) => (
                <button
                  key={a}
                  aria-pressed={forecast === a}
                  disabled={!!scores}
                  onClick={() => setForecast(a)}
                >
                  {choice(a)}
                </button>
              ))}
            </div>
          </fieldset>
          {!scores && (
            <button
              className="sparbots-primary"
              disabled={!forecast}
              onClick={() =>
                setScores(
                  evaluateClues(draft.cards, draft.floor as Floor, round),
                )
              }
            >
              {t("upperGames.bot.test")}
            </button>
          )}
          {scores && (
            <>
              <p role="status">{t("upperGames.bot.scores", scores)}</p>
              <fieldset>
                <legend>{t("upperGames.bot.conclude")}</legend>
                <div className="sparbots-actions">
                  {answers.map((a) => (
                    <button
                      key={a}
                      onClick={() => {
                        if (
                          a ===
                          (scores.pose === scores.light
                            ? "tie"
                            : scores.pose > scores.light
                              ? "pose"
                              : "light")
                        )
                          onDone();
                        else setWrong(true);
                      }}
                    >
                      {choice(a)}
                    </button>
                  ))}
                </div>
              </fieldset>
              {wrong && <p role="status">{t("upperGames.bot.retry")}</p>}
            </>
          )}
        </>
      )}
    </section>
  );
}
