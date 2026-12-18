import { useState } from "react";
import { Experiment, Meter } from "../shared/Experiment";
import { chanceOfOne } from "./model";
import type { TFunction } from "i18next";
import { ArrowLeft, ArrowRight, Eraser, Undo2 } from "lucide-react";
import { BeadGlyph, Lupa, StoneGlyph } from "./art";
import {
  decodePath,
  left,
  tally,
  type BeadRun,
  type Bit,
  type Mood,
  type Slot,
  type Station,
  type Stone,
  type Trial,
  type Verb,
} from "./model";

export type BenchPlace = Pick<Station, "start" | "slots" | "tray" | "exact">;

function Marks({
  t,
  trial,
  label,
}: {
  t: TFunction;
  trial: Trial;
  label?: string;
}) {
  const { zeros, ones } = tally(trial);
  const row = (bit: Bit, n: number) => (
    <li>
      <BeadGlyph bead={bit ? "one" : "zero"} size={22} />
      <span className="ll-marks" aria-hidden="true">
        {Array.from({ length: n }, (_, i) => (
          <i key={i} data-bit={bit} />
        ))}
      </span>
      <b aria-hidden="true">{n}</b>
      <span className="ll-sr">{t(bit ? "count1" : "count0", { n })}</span>
    </li>
  );
  return (
    <div className="ll-count">
      {label && <small>{label}</small>}
      <ul>
        {row(0, zeros)}
        {row(1, ones)}
      </ul>
    </div>
  );
}

/** A small, still picture of a path: start, stones in order, end. */
export function PathStrip({
  t,
  start,
  code,
}: {
  t: TFunction;
  start: Bit;
  code: string;
}) {
  const path = decodePath(code) ?? [];
  const words = path
    .map((stone) => (stone ? t("stones." + stone) : t("empty")))
    .join(", ");
  return (
    <span className="ll-strip" role="img" aria-label={words}>
      <BeadGlyph bead={start ? "one" : "zero"} size={20} />
      {path.map((stone, i) =>
        stone ? (
          <StoneGlyph key={i} stone={stone} size={24} />
        ) : (
          <i key={i} className="ll-gap" />
        ),
      )}
    </span>
  );
}

/**
 * The stone path workbench: a fresh qubit on the left, the spots in order,
 * and Lupa at the end. A learner picks a spot, then a stone for it.
 */
export default function Bench({
  t,
  place,
  trial,
  kept,
  run,
  step,
  busy,
  selected,
  onSelect,
  locked,
  onPlace,
  onSwap,
  onUndo,
  mood,
  charms,
}: {
  t: TFunction;
  place: BenchPlace;
  trial: Trial;
  kept: Trial | null;
  /** The last bead sent on this path, for the trace under the stones. */
  run: BeadRun | null;
  /** Where the travelling bead is: -1 at rest, 0..slots-1 on a spot, slots at Lupa. */
  step: number;
  busy: boolean;
  selected: number;
  onSelect: (slot: number) => void;
  /** A spot that may not change yet, with the reason announced by the caller. */
  locked: (slot: number) => boolean;
  onPlace: (slot: number, stone: Slot) => void;
  onSwap: (a: number, b: number) => void;
  onUndo?: () => void;
  mood: Mood;
  charms: readonly Verb[];
}) {
  const path = decodePath(trial.path) ?? [];
  const arrived = step < 0 || step >= place.slots;
  const seen = run && arrived ? run.result : null;
  const chosen = path[selected] ?? null;
  // The newest reading joins the count when the bead reaches Lupa.
  const counted =
    run && !arrived ? { ...trial, bits: trial.bits.slice(0, -1) } : trial;
  const options = place.tray.filter(
    (stone) => stone === chosen || left(place, path, stone) > 0,
  );
  return (
    <div className="ll-bench">
      <ol className="ll-path" data-slots={place.slots}>
        <li className="ll-end">
          <BeadGlyph bead={place.start ? "one" : "zero"} size={40} />
          <span className="ll-sr">{t("start", { n: place.start })}</span>
        </li>
        {path.map((stone, slot) => {
          const here =
            run && (arrived || step >= slot) ? run.trace[slot] : null;
          const peek =
            run && (arrived || step >= slot) ? run.peeks[slot] : null;
          return (
            <li key={slot} data-here={step === slot}>
              <button
                type="button"
                className="ll-spot"
                aria-pressed={selected === slot}
                aria-label={
                  t("spot", { n: slot + 1 }) +
                  ": " +
                  (stone ? t("stones." + stone) : t("empty"))
                }
                disabled={busy}
                onClick={() => onSelect(slot)}
              >
                <span className="ll-spot-n" aria-hidden="true">
                  {slot + 1}
                </span>
                {stone ? (
                  <StoneGlyph stone={stone} size={44} />
                ) : (
                  <span className="ll-hole" aria-hidden="true" />
                )}
                <span className="ll-spot-name" aria-hidden="true">
                  {stone ? t("stones." + stone) : ""}
                </span>
              </button>
              <span className="ll-trace" aria-hidden="true">
                {here && <BeadGlyph bead={here} size={24} />}
                {peek !== null && peek !== undefined && (
                  <b className="ll-peeked">{peek}</b>
                )}
              </span>
            </li>
          );
        })}
        <li className="ll-end ll-reader" data-here={step === place.slots}>
          <Lupa
            seen={seen}
            looking={step === place.slots || (!!run && arrived)}
            mood={mood}
            charms={charms}
            size={72}
          />
        </li>
      </ol>
      <div
        className="ll-tray"
        role="group"
        aria-label={t("tray", { n: selected + 1 })}
      >
        {options.map((stone: Stone) => (
          <button
            type="button"
            key={stone}
            className="ll-pick"
            aria-pressed={chosen === stone}
            aria-describedby={"ll-help-" + stone}
            disabled={busy || locked(selected) || chosen === stone}
            onClick={() => onPlace(selected, stone)}
          >
            <StoneGlyph stone={stone} size={36} />
            <span>{t("stones." + stone)}</span>
          </button>
        ))}
        {options.map((stone: Stone) => (
          <span key={stone} className="ll-sr" id={"ll-help-" + stone}>
            {t("stoneHelp." + stone)}
          </span>
        ))}
        {place.exact ? (
          <>
            <button
              type="button"
              className="ll-pick ll-plain"
              aria-label={t("moveLeft")}
              disabled={busy || locked(-1) || selected === 0}
              onClick={() => onSwap(selected, selected - 1)}
            >
              <ArrowLeft aria-hidden="true" />
            </button>
            <button
              type="button"
              className="ll-pick ll-plain"
              aria-label={t("moveRight")}
              disabled={busy || locked(-1) || selected === place.slots - 1}
              onClick={() => onSwap(selected, selected + 1)}
            >
              <ArrowRight aria-hidden="true" />
            </button>
          </>
        ) : (
          <button
            type="button"
            className="ll-pick ll-plain"
            disabled={busy || locked(selected) || chosen === null}
            onClick={() => onPlace(selected, null)}
          >
            <Eraser aria-hidden="true" />
            <span>{t("takeOut")}</span>
          </button>
        )}
        {onUndo && (
          <button
            type="button"
            className="ll-pick ll-plain"
            disabled={busy}
            onClick={onUndo}
          >
            <Undo2 aria-hidden="true" />
            <span>{t("undo")}</span>
          </button>
        )}
      </div>
      <div className="ll-counts">
        <Marks t={t} trial={counted} label={kept ? t("now") : t("count")} />
        {kept && (
          <div className="ll-kept">
            <small>
              {t("kept")}{" "}
              <PathStrip t={t} start={place.start} code={kept.path} />
            </small>
            <Marks t={t} trial={kept} />
          </div>
        )}
      </div>
    </div>
  );
}

export function comparePeek(start: Bit, code: string) {
  const path = decodePath(code) ?? [];
  const without = path.map((stone) => (stone === "peek" ? null : stone));
  return {
    withPeek: chanceOfOne(start, path),
    withoutPeek: chanceOfOne(start, without),
  };
}
export function PeekLab({
  t,
  start,
  code,
}: {
  t: TFunction;
  start: Bit;
  code: string;
}) {
  const [guide, setGuide] = useState(false);
  const active = guide ? "SPS" : code;
  const source = guide ? 0 : start;
  const { withPeek, withoutPeek } = comparePeek(source, active);
  return (
    <Experiment title={t("peekCompare")}>
      <div className="bb-options">
        <button
          type="button"
          aria-pressed={!guide}
          onClick={() => setGuide(false)}
        >
          {t("myStones")}
        </button>
        <button
          type="button"
          aria-pressed={guide}
          onClick={() => setGuide(true)}
        >
          {t("peekDemo")}
        </button>
      </div>
      <p>{t("chanceOne")}</p>
      <div aria-live="polite">
        {[active, active.replace(/P/g, "_")].map((path, i) => {
          const value = i ? withoutPeek : withPeek;
          return (
            <Meter
              key={i}
              value={value}
              total={1}
              suffix={value * 100 + "%"}
              label={
                <>
                  <small>{t(i ? "peekOff" : "peekOn")}</small>
                  <br />
                  <PathStrip t={t} start={source} code={path} />
                </>
              }
            />
          );
        })}
        <p>{t(withPeek === withoutPeek ? "peekSame" : "learned.point")}</p>
      </div>
      <small>{t("circuit")}</small>
    </Experiment>
  );
}
