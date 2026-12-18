import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Experiment, Meter } from "../shared/Experiment";
import { CLUES, testSignals, type Draft, type Floor } from "./model";
export function Votes({
  draft,
  round,
  upper,
}: {
  draft: Draft;
  round: number;
  upper: boolean;
}) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const [clue, setClue] = useState(draft.clue);
  const floor = draft.floor as Floor;
  const rows = testSignals(draft.cards, floor, round);
  const row = rows[index];
  const vote = row[clue];
  const shifted = floor === 3 && round > 0;
  const before = shifted ? testSignals(draft.cards, floor, 0) : [];
  const counts = (seen: boolean) => rows.filter((x) => x.seen === seen);
  const signalName = (r: typeof row) =>
    [
      t("sparbots.poses." + r.signal.pose),
      t("sparbots.lights." + r.signal.light),
    ].join(" · ");
  return (
    <Experiment title={t(shifted ? "vault.changed" : "vault.voteLab")}>
      <div className="bb-options">
        {CLUES.map((c) => (
          <button
            type="button"
            key={c}
            aria-pressed={clue === c}
            onClick={() => setClue(c)}
          >
            {t("sparbots.clues." + c)}
          </button>
        ))}
      </div>
      {shifted && (
        <>
          <p>{t("vault.frozen")}</p>
          <Meter
            label={t("vault.old")}
            value={
              rows.filter((r, i) => r[clue].move === before[i].expected).length
            }
            total={rows.length}
          />
          <Meter
            label={t("vault.new")}
            value={rows.filter((r) => r[clue].correct).length}
            total={rows.length}
          />
        </>
      )}
      {upper &&
        [true, false].map((seen) =>
          counts(seen).length ? (
            <Meter
              key={String(seen)}
              label={t(seen ? "vault.familiar" : "vault.unseen")}
              value={counts(seen).filter((r) => r[clue].correct).length}
              total={counts(seen).length}
            />
          ) : seen ? null : (
            <p key="none">{t("vault.allSeen")}</p>
          ),
        )}
      <p>{t("vault.voteHelp")}</p>
      <div className="bb-options">
        {rows.map((r, i) => (
          <button
            key={i}
            type="button"
            aria-label={signalName(r) + " " + (r[clue].correct ? "✓" : "×")}
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
          >
            {i + 1} {r[clue].correct ? "✓" : "×"}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <strong>
          {signalName(row)} · {t(row.seen ? "vault.familiar" : "vault.unseen")}
        </strong>
        {!vote.matching.length && draft.cards.length > 0 && (
          <p>{t("vault.fallback")}</p>
        )}
        {draft.cards
          .filter((c) => !vote.matching.length || vote.matching.includes(c.id))
          .map((c) => (
            <p key={c.id}>
              {t("vault.voted", {
                n: c.id,
                move: t("sparbots.moves." + c.move),
              })}
            </p>
          ))}
        {vote.tied && <p>{t("sparbots.tie")}</p>}
        <p>
          {t("vault.expected", {
            bot: vote.move
              ? t("sparbots.moves." + vote.move)
              : t("sparbots.noMove"),
            right: t("sparbots.moves." + row.expected),
          })}
        </p>
      </div>
    </Experiment>
  );
}
