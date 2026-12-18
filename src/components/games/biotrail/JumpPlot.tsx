import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  ReferenceLine,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { jumpTrace } from "./model";
const spring = jumpTrace("spring").trace,
  glide = jumpTrace("glide").trace;
const frames = Array.from(
  { length: Math.max(spring.length, glide.length) },
  (_, i) => ({ t: i / 60, spring: spring[i] ?? 0, glide: glide[i] ?? 0 }),
);
export default function JumpPlot() {
  const { t } = useTranslation();
  const [frame, setFrame] = useState(spring.length - 1);
  const row = frames[frame];
  return (
    <>
      <p>{t("vault.jumpAxis")}</p>
      <div aria-hidden="true" style={{ height: 148, minWidth: 0 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={frames}
            margin={{ left: 0, top: 6, bottom: 0, right: 14 }}
          >
            <CartesianGrid vertical={false} stroke="#c3daec" />
            <XAxis
              type="number"
              dataKey="t"
              domain={[0, "dataMax"]}
              ticks={[0, 0.4, 0.8, 1.2]}
              fontSize={12}
            />
            <YAxis width={34} fontSize={12} />
            <Line
              dataKey="spring"
              strokeWidth={3}
              stroke="#006b64"
              dot={false}
              isAnimationActive={false}
            />
            <Line
              dataKey="glide"
              strokeWidth={3}
              strokeDasharray="5 3"
              stroke="#5b41bc"
              dot={false}
              isAnimationActive={false}
            />
            <ReferenceLine x={row.t} strokeWidth={2} stroke="#ae4512" />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <label>
        {t("vault.jumpTime")}
        <input
          type="range"
          min={0}
          max={frames.length - 1}
          value={frame}
          onChange={(e) => setFrame(e.target.valueAsNumber)}
        />
      </label>
      <output>
        {t("vault.jumpNow", {
          time: row.t.toFixed(2),
          spring:
            t("biotrail.tools.spring.name") + " " + Math.round(row.spring),
          glide: t("biotrail.tools.glide.name") + " " + Math.round(row.glide),
        })}
      </output>
      <p>{t("vault.jumpWhy")}</p>
      <aside className="rounded-lg bg-white p-3">
        <strong>{t("vault.frogTitle")}</strong>
        <p>{t("vault.frogTiming")}</p>
        <small>Astley &amp; Roberts · 2012 · doi:10.1098/rsbl.2011.0982</small>
      </aside>
    </>
  );
}
