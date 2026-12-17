/**
 * Original vector art for Lupa's Lagoon. Every figure is drawn here from
 * plain shapes; nothing is traced or imported. Shapes carry the meaning
 * (circle for 0, triangle for 1, spiral for swirled), so colour is never
 * the only cue.
 */
import type { Bead, Outcomes, Stone } from "@shared/progression/lagoon";
import type { PlaceId } from "./world";
import type { Mood, Verb } from "./model";

type Box = { size?: number; className?: string; title?: string };
const frame = ({ size = 32, className, title }: Box) => ({
  width: size,
  height: size,
  viewBox: "0 0 32 32",
  className,
  role: title ? ("img" as const) : undefined,
  "aria-label": title,
  "aria-hidden": title ? undefined : true,
  focusable: false as const,
});

/** A qubit bead as the model holds it. A swirled bead shows no number. */
export function BeadGlyph({ bead, ...box }: Box & { bead: Bead }) {
  return (
    <svg {...frame(box)}>
      {bead === "zero" && (
        <>
          <circle cx="16" cy="16" r="11" className="ll-zero" />
          <text x="16" y="21" className="ll-digit">
            0
          </text>
        </>
      )}
      {bead === "one" && (
        <>
          <path d="M16 3.5 29 27H3Z" className="ll-one" />
          <text x="16" y="24" className="ll-digit">
            1
          </text>
        </>
      )}
      {(bead === "plus" || bead === "minus") && (
        <g transform={bead === "minus" ? "matrix(-1 0 0 1 32 0)" : undefined}>
          <circle cx="16" cy="16" r="11.5" className="ll-swirled" />
          <path
            d="M16 16c0-3 4-3 4 0s-7 5-8 0 5-9 9-6 5 9 1 13"
            className="ll-spiral"
          />
        </g>
      )}
    </svg>
  );
}

/** What a path can show: a circle, a triangle, or the pair. */
export function OutcomeGlyph({ show, ...box }: Box & { show: Outcomes }) {
  return (
    <svg {...frame(box)}>
      {show !== "one" && (
        <circle
          cx={show === "both" ? 9.5 : 16}
          cy="16"
          r={show === "both" ? 7 : 10}
          className="ll-zero"
        />
      )}
      {show !== "zero" && (
        <path
          d={show === "both" ? "M22.5 8 30 23H15Z" : "M16 5 28 26H4Z"}
          className="ll-one"
        />
      )}
    </svg>
  );
}

export function StoneGlyph({ stone, ...box }: Box & { stone: Stone }) {
  return (
    <svg {...frame(box)}>
      <path
        d="M5 20c-2-8 4-15 11-15s13 6 11 15c-1 5-6 8-11 8S6 25 5 20Z"
        className={"ll-stone ll-stone-" + stone}
      />
      {stone === "flip" && (
        <g className="ll-mark">
          <path d="M10 14c2-4 9-5 12-1" />
          <path d="m22 9 1 5-5 0" />
          <path d="M22 19c-2 4-9 5-12 1" />
          <path d="m10 24-1-5 5 0" />
        </g>
      )}
      {stone === "swirl" && (
        <path
          d="M16 17c0-2 3-2 3 0s-5 4-6 0 4-7 7-5 4 7 1 10"
          className="ll-mark"
        />
      )}
      {stone === "peek" && (
        <g className="ll-mark">
          <circle cx="14.5" cy="15" r="5.5" />
          <path d="m19 19 5 5" />
        </g>
      )}
    </svg>
  );
}

/**
 * Lupa: a drop of lagoon water with a reed-leaf sail and a round lens on her
 * front. A reading appears inside the lens. Her eyes and lean follow what the
 * learner has asked of her; her sail carries one charm per kind of move.
 */
export function Lupa({
  seen,
  looking = false,
  mood = "easy",
  charms = [],
  size = 64,
  className,
  title,
}: Box & {
  seen?: 0 | 1 | null;
  looking?: boolean;
  mood?: Mood;
  charms?: readonly Verb[];
}) {
  const lean = mood === "curious" ? -6 : mood === "patient" ? 4 : 0;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable={false}
    >
      <ellipse cx="32" cy="59" rx="15" ry="3" className="ll-shadow" />
      <g transform={`rotate(${lean} 32 56)`}>
        <path d="M33 12c7-9 16-9 19-7-3 9-9 13-18 13Z" className="ll-sail" />
        <path d="M34 17 49 7" className="ll-vein" />
        <path
          d="M32 12c9 9 17 18 17 28 0 10-7.5 17-17 17S15 50 15 40c0-10 8-19 17-28Z"
          className="ll-drop"
        />
        <path d="M22 37c0-5 3-10 7-14" className="ll-shine" />
        {mood === "patient" && !looking ? (
          <g className="ll-lid">
            <path d="M22 31q3 3 6 0" />
            <path d="M36 31q3 3 6 0" />
          </g>
        ) : (
          <g className="ll-eye">
            <circle cx="25" cy="30" r={looking ? 3.4 : 2.6} />
            <circle cx="39" cy="30" r={looking ? 3.4 : 2.6} />
          </g>
        )}
        <circle
          cx="32"
          cy="43"
          r="9"
          className={"ll-lens" + (looking ? " ll-lens-on" : "")}
        />
        {seen === 0 && <circle cx="32" cy="43" r="4.6" className="ll-zero" />}
        {seen === 1 && <path d="M32 37.5 37.5 47h-11Z" className="ll-one" />}
        {charms.map((verb, i) => (
          <Charm key={verb} verb={verb} x={36 + i * 4.6} y={13 - i * 1.8} />
        ))}
      </g>
    </svg>
  );
}

/** Five small charms, one per move: Try, Notice, Change, Keep, Go back. */
function Charm({ verb, x, y }: { verb: Verb; x: number; y: number }) {
  const d: Record<Verb, string> = {
    try: "M0-2 2 2h-4Z",
    notice: "M-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
    change: "M-2-2h4v4h-4Z",
    keep: "M0-2.4 2.4 0 0 2.4-2.4 0Z",
    back: "M-2.4 0 0-2.4V-1h2.4v2H0v1.4Z",
  };
  return (
    <path
      d={d[verb]}
      transform={`translate(${x} ${y})`}
      className={"ll-charm ll-charm-" + verb}
    />
  );
}
export function CharmGlyph({ verb, ...box }: Box & { verb: Verb }) {
  return (
    <svg {...frame(box)}>
      <g transform="translate(16 16) scale(4)">
        <Charm verb={verb} x={0} y={0} />
      </g>
    </svg>
  );
}

/** The explorer, seen from the path: a wide reed hat and a rain cape. */
export function Explorer({
  size = 32,
  facing = 1,
}: {
  size?: number;
  facing?: 1 | -1;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden
      focusable={false}
    >
      <ellipse cx="16" cy="29" rx="8" ry="2" className="ll-shadow" />
      <g transform={facing === -1 ? "matrix(-1 0 0 1 32 0)" : undefined}>
        <path d="M9 28c0-7 3-11 7-11s7 4 7 11Z" className="ll-cape" />
        <circle cx="16" cy="13" r="5" className="ll-face" />
        <path d="M4 12c3-7 21-7 24 0-6 3-18 3-24 0Z" className="ll-hat" />
        <path d="M11 8c2-4 8-4 10 0Z" className="ll-hat-top" />
        <circle cx="18.5" cy="13.5" r="0.9" className="ll-dot" />
      </g>
    </svg>
  );
}

/** The friends of the lagoon. Each changes once its wish is answered. */
export function Friend({
  place,
  awake = false,
  size = 56,
  title,
}: {
  place: PlaceId;
  awake?: boolean;
  size?: number;
  title?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable={false}
      className={"ll-friend" + (awake ? " ll-awake" : "")}
    >
      {place === "landing" && (
        <>
          <path d="M6 38q9-5 18 0t18 0v6H6Z" className="ll-water" />
          <path d="M14 36c0-12 4-20 10-20s10 8 10 20Z" className="ll-buoy" />
          <path d="M14 30h20" className="ll-band" />
          <rect x="21" y="8" width="6" height="9" rx="2" className="ll-bell" />
          <circle cx="24" cy="7" r={awake ? 4 : 2.5} className="ll-lamp" />
          {awake ? (
            <path d="M19 25q2-2 4 0m2 0q2-2 4 0" className="ll-line" />
          ) : (
            <path d="M19 25h4m2 0h4" className="ll-line" />
          )}
        </>
      )}
      {place === "falls" && (
        <>
          <path d="M6 40q9-5 18 0t18 0v4H6Z" className="ll-water" />
          <g className="ll-wheel">
            <circle cx="24" cy="24" r="14" className="ll-rim" />
            {[0, 45, 90, 135].map((a) => (
              <path
                key={a}
                d="M10 24h28"
                transform={`rotate(${a} 24 24)`}
                className="ll-spoke"
              />
            ))}
          </g>
          <circle cx="24" cy="24" r="4" className="ll-lamp" />
        </>
      )}
      {place === "sands" && (
        <>
          <path d="M4 40c8-4 32-4 40 0v4H4Z" className="ll-sand" />
          <ellipse cx="24" cy="30" rx="12" ry="8" className="ll-crab" />
          <path
            d="M12 28c-5-2-6-8-2-11m26 11c5-2 6-8 2-11"
            className="ll-claw"
          />
          <circle cx="20" cy="22" r="2" className="ll-dot" />
          <circle cx="28" cy="22" r="2" className="ll-dot" />
          {awake && <path d="M7 42h6m4 0h4m6 0h6m4 0h4" className="ll-line" />}
        </>
      )}
      {place === "pool" && (
        <>
          <path
            d={awake ? "M4 40h40v4H4Z" : "M4 40q5-4 10 0t10 0 10 0 10 0v4H4Z"}
            className="ll-water"
          />
          <path d="M22 40V24m6 16V26" className="ll-leg" />
          <path
            d="M16 26c0-7 6-10 12-8s8 8 4 12c-6 2-12 1-16-4Z"
            className="ll-heron"
          />
          <path d="M28 18c2-6 0-10 4-12" className="ll-neck" />
          <path d="M32 6l8 2-8 2Z" className="ll-beak" />
          <circle cx="32" cy="7" r="1" className="ll-dot" />
        </>
      )}
      {place === "point" && (
        <>
          <path d="M6 42h36v2H6Z" className="ll-sand" />
          <path
            d="M14 42c-2-12 4-20 12-20 6 0 10 6 8 20Z"
            className="ll-pelican"
          />
          <circle cx="26" cy="16" r="6" className="ll-pelican" />
          <path d="M30 16h12l-10 6Z" className="ll-beak" />
          <circle cx="27" cy="14" r="1.2" className="ll-dot" />
          <path d="M8 12l12 5" className="ll-scope" />
          <circle
            cx="8"
            cy="12"
            r="3"
            className={"ll-lens" + (awake ? " ll-lens-on" : "")}
          />
        </>
      )}
      {place === "bridge" && (
        <>
          <path d="M4 40h40v4H4Z" className="ll-board" />
          <path d="M12 40V18m24 22V18" className="ll-post" />
          <circle cx="12" cy="13" r="6" className="ll-lamp" />
          <circle cx="36" cy="13" r="6" className="ll-lamp" />
          <path d="M12 9.5 15.5 16h-7Z" className="ll-one" />
          <circle cx="36" cy="13" r="3" className="ll-zero" />
        </>
      )}
      {place === "light" && (
        <>
          <path d="M6 44h36l-4-6H10Z" className="ll-sand" />
          <path d="M18 40l2-24h8l2 24Z" className="ll-tower" />
          <path d="M19 26h10m-9-6h8" className="ll-band" />
          <rect x="18" y="8" width="12" height="8" rx="2" className="ll-lamp" />
          <path d="M16 8h16l-8-6Z" className="ll-roof" />
          {awake && (
            <path d="M30 12 46 6v12Z M18 12 2 6v12Z" className="ll-beam" />
          )}
        </>
      )}
    </svg>
  );
}
