import { useId } from "react";
import {
  angles,
  scales,
  type Setting,
  type Sport,
} from "@shared/progression/workshop";

/** Both the flag and landing use the same metre scale. The two end margins
 * include the full range of the changed starting positions / angles. */
export function Field({
  event,
  flag,
  value,
  setting,
  reduced,
}: {
  event: Sport;
  flag: number;
  value: number | null;
  setting: Setting;
  reduced: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const max = event === "toss" ? 24 : event === "jump" ? 2.4 : 7;
  const step = event === "toss" ? 2 : event === "jump" ? 0.2 : 0.5;
  const x = (m: number) => 38 + (m * 514) / max;
  const start = event === "dash" ? x((setting - 1) * 0.5) : x(0);
  const end = x(value ?? 0);
  const y = 143;
  const height =
    event === "dash"
      ? 0
      : event === "jump"
        ? 66 + 10 * setting
        : ((end - start) * Math.tan((angles[setting] * Math.PI) / 180)) / 2;
  const path =
    "M" +
    start +
    " " +
    y +
    " Q" +
    (start + end) / 2 +
    " " +
    (y - height) +
    " " +
    end +
    " " +
    y;
  const tolerance =
    flag === 14 ? 0.5 : (scales[event][1] - scales[event][0]) / 20;
  return (
    <svg viewBox="0 0 590 216" aria-hidden="true" className="ws-scene">
      <defs>
        <linearGradient id={id + "sky"} x2="0" y2="1">
          <stop stopColor="#70d7ff" />
          <stop offset="1" stopColor="#edfbff" />
        </linearGradient>
        <g id={id + "tree"}>
          <path d="M0 0v-30" stroke="#34524d" strokeWidth={6} />
          <path
            d="M-16 -13L-5 -45Q0 -59 5 -45L16 -13Q0 -8 -16 -13"
            fill="#158574"
          />
        </g>
        <g id={id + "cloud"} fill="white">
          <rect width="74" height="13" rx="7" />
          <circle cx="21" cy="1" r="11" />
          <circle cx="43" cy="-3" r="17" />
        </g>
      </defs>
      <rect width="590" height="138" fill={"url(#" + id + "sky)"} />
      <circle cx="516" cy="33" r="19" fill="#ffe785" />
      <use href={"#" + id + "cloud"} x="80" y="37" />
      <use href={"#" + id + "cloud"} x="380" y="52" />
      <path d="M0 92Q95 10 229 97T490 70Q540 50 590 88V131H0" fill="#70cba8" />
      <path d="M0 84C90 126 230 44 363 88S505 81 590 74V140H0" fill="#3faf76" />
      {[22, 51, 188, 384, 462, 558].map((n, i) => (
        <use
          key={n}
          href={"#" + id + "tree"}
          transform={
            "translate(" + n + " 115) scale(" + (i % 2 === 0 ? 0.82 : 1) + ")"
          }
        />
      ))}
      <path d="M0 117H590" stroke="#efffa0" strokeWidth="13" />
      <path fill="#bc5435" d="M0 123H590V175H0Z" />
      <path d="M0 128H590M0 161H590" stroke="#ffe3ce" strokeWidth="3" />
      <path d="M0 146H590" stroke="#ffd1b6" strokeDasharray="9 7" />
      <rect
        x={x(flag - tolerance)}
        width={x(flag + tolerance) - x(flag - tolerance)}
        y={123}
        height="44"
        fill="#fff082"
        opacity=".9"
      />
      <g transform={"translate(" + x(flag) + " 0)"}>
        <path
          d="M0 161V36"
          stroke="#192e4e"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M0 37L42 51L0 66Z"
          fill="#ff4765"
          stroke="#762a4c"
          strokeWidth="2"
        />
        <rect x="-45" y="5" width="90" height="28" rx="12" fill="#142f52" />
        <text
          textAnchor="middle"
          y="25"
          fill="white"
          fontSize="19"
          fontWeight="900"
        >
          {flag} m
        </text>
      </g>
      {value !== null && (
        <>
          <path
            d={path}
            fill="none"
            stroke="#143658"
            strokeWidth="4"
            strokeDasharray="5 5"
          />
          <circle
            cx={end}
            cy={y}
            r="8"
            fill="#fff"
            stroke="#173459"
            strokeWidth="4"
          />
        </>
      )}
      <g
        transform={
          value === null
            ? "translate(" + start + " " + y + ")"
            : reduced
              ? "translate(" + end + " " + y + ")"
              : undefined
        }
      >
        {value !== null && !reduced && (
          <animateMotion
            path={path}
            dur=".8s"
            fill="freeze"
            calcMode="linear"
          />
        )}
        {event === "toss" ? (
          <g>
            <circle r="12" fill="#fcee37" stroke="#162e49" strokeWidth="3" />
            <path
              d="M-8 -8Q0 -1 -8 8 M8 -8Q0 -1 8 8"
              fill="none"
              stroke="white"
              strokeWidth="3"
            />
          </g>
        ) : (
          <g fill="#ffd73b" stroke="#142f52" strokeWidth="3">
            <path
              d="M-10 -2L-3 -14H4L12 -3M-16 -21L0 -18L17 -28"
              strokeWidth="6"
              strokeLinecap="round"
              fill="none"
            />
            <rect x="-11" y="-27" width="22" height="18" rx="5" />
            <rect x="-16" y="-49" width="34" height="25" rx="8" />
            <rect
              x="-10"
              y="-43"
              width="24"
              height="12"
              fill="#192e4e"
              rx="5"
            />
            <path d="M0 -40V-34M9 -40V-34" stroke="#abffff" />
          </g>
        )}
      </g>
      <rect y="168" width="590" height="48" fill="#fff7df" />
      {Array.from({ length: Math.round(max / step) + 1 }, (_, i) => (
        <g key={i} transform={"translate(" + x(i * step) + " 168)"}>
          <path
            d={i % 2 ? "M0 0V8" : "M0 0V15"}
            stroke="#172d49"
            strokeWidth="3"
          />
          {!(i % 2) && (
            <text
              textAnchor="middle"
              y="38"
              fontWeight="800"
              fontSize="21"
              fill="#172d49"
            >
              {Number((i * step).toFixed(1))}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
