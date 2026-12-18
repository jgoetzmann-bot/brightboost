import {
  mesh,
  train,
  type Wheel,
  type Machine as Layout,
} from "@shared/progression/workshop";

const colors = { 8: "#54dfc8", 12: "#ffc54d", 16: "#fe8fab" };
const point = (r: number, a: number) =>
  [Math.cos(a) * r, Math.sin(a) * r].join(",");
const radius = (n: Wheel) => n * 3.25;
function Cog({
  n,
  x = 0,
  y = 0,
  turns = 0,
  angle = 0,
  idler = false,
}: {
  n: Wheel;
  x?: number;
  y?: number;
  turns?: number;
  angle?: number;
  idler?: boolean;
}) {
  const r = radius(n);
  const pitch = (2 * Math.PI) / n;
  // Equal circular pitch. The middle wheel starts half a tooth out of phase.
  const outline = Array.from({ length: n }, (_, i) =>
    [-0.34, -0.18, 0.18, 0.34]
      .map((p, j) => point(r + (j === 1 || j === 2 ? 4 : -5), pitch * (i + p)))
      .join(" "),
  ).join(" ");
  return (
    <g transform={"translate(" + x + " " + y + ")"}>
      <g transform={"rotate(" + (angle + (idler ? 180 / n : 0)) + ")"}>
        <g>
          {turns !== 0 && (
            <animateTransform
              attributeName="transform"
              type="rotate"
              from="0"
              to={String(360 * turns)}
              dur="2s"
              fill="freeze"
            />
          )}
          <polygon
            points={outline}
            fill={colors[n]}
            stroke="#10243e"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle r={r - 6} stroke="#0c364b" strokeWidth="1.5" fill="none" />
          {Array.from({ length: n / 2 }, (_, i) => (
            <g
              key={i}
              transform={"rotate(" + (i * 720) / n + ")"}
              fill="#163052"
            >
              {n === 8 ? (
                <circle cx="17" r="2.4" />
              ) : n === 12 ? (
                <rect x="19" y="-3" width="10" height="6" rx="2" />
              ) : (
                <path d="M22 0L33 -7L42 0L33 7Z" />
              )}
            </g>
          ))}
          <path d={"M-3 " + (-r + 6) + "h6l-3 7Z"} fill="white" />
        </g>
      </g>
      <circle
        r={n === 8 ? 13 : 17}
        fill="#f7fbfb"
        stroke="#163052"
        strokeWidth="2.5"
      />
      <text
        textAnchor="middle"
        y="6"
        fontSize="18"
        fontWeight="900"
        fill="#173251"
      >
        {n}
      </text>
    </g>
  );
}
export function Piece({ n }: { n: Wheel }) {
  return (
    <svg viewBox="-60 -60 120 120" aria-hidden="true" className="ws-piece">
      <Cog n={n} />
    </svg>
  );
}
export function Machine({
  layout,
  wheel,
  reduced,
  run = false,
  quarters = 0,
  children,
}: {
  layout: Layout;
  wheel: Wheel | null;
  reduced: boolean;
  run?: boolean;
  quarters?: number;
  children?: React.ReactNode;
}) {
  const gears = train(layout, wheel ?? 12);
  const turns = mesh(gears);
  const xs = [
    270 - radius(gears[1]) - radius(gears[0]),
    270,
    270 + radius(gears[1]) + radius(gears[2]),
  ];
  const rings = run && turns[2] === layout.goal;
  return (
    <div className="ws-machine">
      <svg
        key={run ? "spin" : "still"}
        className="ws-scene"
        viewBox="0 0 540 178"
        aria-hidden="true"
      >
        <rect width="540" height="178" fill="#15385a" />
        <path
          d="M0 23H540M0 156H540"
          stroke="#244967"
          strokeWidth="2"
          strokeDasharray="4 9"
        />
        <rect
          x="15"
          y="15"
          width="510"
          height="148"
          rx="16"
          stroke="#537a94"
          strokeWidth="3"
          fill="none"
        />
        {[
          [28, 28],
          [512, 28],
          [28, 150],
          [512, 150],
        ].map(([x, y]) => (
          <circle cx={x} cy={y} key={x + "-" + y} r="5" fill="#7a9fb6" />
        ))}
        <path
          d="M65 92H474"
          stroke="#091d35"
          strokeWidth="17"
          strokeLinecap="round"
        />
        <path
          d="M65 92H474"
          stroke="#8dacc0"
          strokeWidth="3"
          strokeDasharray="5 7"
        />
        <path
          d="M40 90L64 66L88 90L64 114Z"
          fill="#53c2f5"
          stroke="#112843"
          strokeWidth="3"
        />
        <path
          d="M53 90H74L65 81M74 90L65 99"
          fill="none"
          stroke="#112843"
          strokeWidth="5"
        />
        <g
          transform="translate(468 88)"
          fill={rings ? "#ffee67" : "#a9bfd0"}
          stroke="#0b263e"
          strokeWidth="3"
        >
          <circle cy="-25" r="5" />
          <circle cy="18" r="7" />
          <path d="M-22 14L-16 5V-5Q-16 -22 0 -22T16 -5V5L22 14Z" />
          {rings && (
            <path
              d="M-31 -14l-9 -5M31 -14l9 -5M0 -37v-8M-30 8l-10 5M30 8l10 5"
              stroke="#ffe678"
              strokeWidth="5"
              strokeLinecap="round"
            />
          )}
        </g>
        {gears.map((n, i) =>
          i === layout.gap && wheel === null ? (
            <circle
              key={i}
              cx={xs[i]}
              cy="92"
              r="42"
              fill="#335e81"
              stroke="#e5f5ff"
              strokeWidth="3"
              strokeDasharray="5 4"
            />
          ) : (
            <g key={i + "-" + Number(run)}>
              <Cog
                n={n}
                x={xs[i]}
                y={92}
                idler={i === 1}
                angle={90 * quarters * turns[i]}
                turns={run && !reduced ? turns[i] : 0}
              />
              {run && (
                <text
                  x={xs[i]}
                  y="28"
                  fill="white"
                  fontWeight="bold"
                  textAnchor="middle"
                  fontSize="24"
                >
                  {i === 1 ? "↺" : "↻"}
                </text>
              )}
            </g>
          ),
        )}
      </svg>
      {children && (
        <div className="ws-gap" style={{ left: xs[layout.gap] / 5.4 + "%" }}>
          {children}
        </div>
      )}
    </div>
  );
}
