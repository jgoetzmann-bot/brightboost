/**
 * Biome Buddy — the four stat bars (Sight · Hearing · Smell · Agility).
 *
 * Meaning never depends on color alone, at any width: every bar carries its
 * emoji, its label, the number, a word band ("just a little / some / good /
 * great") stacked under the label, and, when a "before" block is given, the
 * delta as text with ▲ / ▼. Each bar is a `role="meter"` with a full
 * accessible name.
 */
import {
  STATS,
  STAT_EMOJI,
  type StatBlock,
  type Stat,
} from "./biomeBuddyModel";
import { STAT_LABEL } from "./biomeBuddyContent";
import { useBuddyLocale } from "./useBuddyLocale";

export type StatBand = "low" | "some" | "good" | "great";

export function statBand(value: number): StatBand {
  if (value >= 75) return "great";
  if (value >= 50) return "good";
  if (value >= 25) return "some";
  return "low";
}

const BAR_COLOR: Record<Stat, string> = {
  sight: "#46B1E6", // brightboost.blue
  hearing: "#69D681", // brightboost.green
  smell: "#c58cf0",
  agility: "#FF9C81", // brightboost.yellow token (coral)
};

export interface StatBarsProps {
  stats: StatBlock;
  before?: StatBlock | null;
  compact?: boolean;
  /** Animate width changes (disabled under reduced motion via CSS). */
  animate?: boolean;
  className?: string;
}

export default function StatBars({
  stats,
  before = null,
  compact = false,
  animate = true,
  className = "",
}: StatBarsProps) {
  const { t, L } = useBuddyLocale();
  return (
    <ul className={`bb-stats flex flex-col gap-2 w-full ${className}`}>
      {STATS.map((stat) => {
        const value = stats[stat];
        const band = t(`biomeBuddy.stat.band.${statBand(value)}`, {
          defaultValue: statBand(value),
        });
        const label = L(STAT_LABEL[stat]);
        const delta = before ? value - before[stat] : 0;
        const deltaText =
          before === null
            ? ""
            : delta > 0
              ? t("biomeBuddy.stat.up", { defaultValue: "up {{n}}", n: delta })
              : delta < 0
                ? t("biomeBuddy.stat.down", {
                    defaultValue: "down {{n}}",
                    n: Math.abs(delta),
                  })
                : t("biomeBuddy.stat.same", { defaultValue: "same" });
        const meterName = t("biomeBuddy.stat.meterAria", {
          defaultValue: "{{stat}}: {{value}} out of 100, {{band}}{{delta}}",
          stat: label,
          value,
          band,
          delta: before
            ? `, ${deltaText}. ${t("biomeBuddy.test.beforeAfter", {
                defaultValue: "Before: {{before}} · This test: {{after}}",
                before: before[stat],
                after: value,
              })}`
            : "",
        });
        const meter = (
          <div
            role="meter"
            aria-label={meterName}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={value}
            aria-valuetext={`${value}, ${band}`}
            className={`bb-meter relative flex-1 min-w-0 rounded-full bg-white/80 border-2 border-[#3a2e22]/20 overflow-hidden ${compact || before ? "h-4" : "h-6"}`}
          >
            <div
              className={`bb-meter-fill absolute inset-y-0 left-0 rounded-full ${animate ? "bb-meter-fill--animate" : ""}`}
              style={{ width: `${value}%`, background: BAR_COLOR[stat] }}
              aria-hidden
            />
          </div>
        );
        if (before) {
          const row =
            "grid grid-cols-[5.5rem_1fr_2rem] items-center gap-1 text-left text-sm tabular-nums";
          return (
            <li
              key={stat}
              className="bb-stat space-y-1 text-[#3a2e22]"
              data-stat={stat}
            >
              <div
                aria-hidden
                className="flex flex-wrap items-center gap-x-2 text-sm"
              >
                <strong>
                  {STAT_EMOJI[stat]} {label}
                </strong>
                <span className="text-xs">{band}</span>
                <strong className="bb-stat-delta ml-auto">
                  {delta > 0 ? "▲" : delta < 0 ? "▼" : "•"} {deltaText}
                </strong>
              </div>
              <div className={row} aria-hidden>
                <span>
                  {t("biomeBuddy.test.beforeVersion", {
                    defaultValue: "Before",
                  })}
                </span>
                <div className="h-4 overflow-hidden rounded-full border-2 border-[#3a2e22]/20">
                  <div
                    className="h-full rounded-full bg-slate-600"
                    style={{ width: `${before[stat]}%` }}
                  />
                </div>
                <span className="text-right">{before[stat]}</span>
              </div>
              <div className={row}>
                <strong aria-hidden>
                  {t("biomeBuddy.test.afterVersion", {
                    defaultValue: "This test",
                  })}
                </strong>
                {meter}
                <strong aria-hidden className="text-right">
                  {value}
                </strong>
              </div>
            </li>
          );
        }
        return (
          <li
            key={stat}
            className="bb-stat flex items-center gap-2"
            data-stat={stat}
          >
            <span
              className={`bb-stat-icon ${compact ? "text-lg" : "text-2xl"}`}
              aria-hidden
            >
              {STAT_EMOJI[stat]}
            </span>
            <span
              className={`bb-stat-label flex flex-col leading-tight shrink-0 ${compact ? "w-16" : "w-20"}`}
              aria-hidden
            >
              <span
                className={`font-extrabold ${compact ? "text-xs" : "text-sm"}`}
              >
                {label}
              </span>
              <span className="bb-stat-band text-[11px] font-bold text-[#5a4c38]">
                {band}
              </span>
            </span>
            {meter}
            <span
              className={`bb-stat-value tabular-nums font-extrabold ${compact ? "text-xs w-7" : "text-sm w-8"} text-right shrink-0`}
              aria-hidden
            >
              {value}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
