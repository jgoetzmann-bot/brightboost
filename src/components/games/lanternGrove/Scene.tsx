import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, MapPin } from "lucide-react";
import {
  animals,
  route,
  available,
  type Draft,
  type Shape,
  type Lamp,
} from "./model";
import { drawIcon, W, H } from "./pixels";
import { paintMap, landscape, sites, camp } from "./world";

export function Pixel({ id, shape }: { id: string | number; shape?: Shape }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const look = shape ?? (typeof id === "number" ? animals[id] : undefined);
  useLayoutEffect(() => {
    const c = ref.current?.getContext?.("2d");
    if (c) drawIcon(c, id, look);
  }, [id, look]);
  return (
    <canvas
      width="36"
      height="36"
      className="lg-pixel"
      aria-hidden="true"
      ref={ref}
    />
  );
}
function Terrain({ zone, field = false }: { zone: number; field?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current?.getContext?.("2d");
    if (c) (field ? landscape : paintMap)(c, zone);
  }, [field, zone]);
  return (
    <>
      <canvas
        className="lg-terrain"
        ref={ref}
        width={W}
        height={H}
        aria-hidden="true"
      />
      <div className="lg-sparks" aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((7 + i * 37) % 97) + "%",
              top: ((8 + i * 13) % 89) + "%",
              animationDelay: -i * 0.49 + "s",
            }}
          />
        ))}
      </div>
    </>
  );
}
const point = ([x, y]: number[]) => ({
  left: (x / W) * 100 + "%",
  top: (y / H) * 100 + "%",
});
const place = (i: number) => (i === 9 ? [271, 112] : sites[i % 3]);
const park = (i: number) =>
  i === 9
    ? [244, 112]
    : [
        [118, 113],
        [303, 107],
        [264, 125],
      ][i % 3];

export function Trail({
  draft,
  meet,
  less,
  tip,
}: {
  draft: Draft;
  meet: (i: number) => void;
  less: boolean;
  tip: string;
}) {
  const { t } = useTranslation("lantern");
  const zone = route(draft),
    ids = available(draft);
  const [target, setTarget] = useState<number | null>(null);
  const [pos, setPos] = useState(camp);
  const [walking, setWalking] = useState(false);
  const [selected, setSelected] = useState(ids[0]);
  const action = ids.includes(selected) ? selected : ids[0];
  const move = useCallback(
    (idx: number, open: boolean) => {
      if (walking) return;
      setSelected(idx);
      if (less || pos.every((v, k) => v === park(idx)[k])) {
        setPos(park(idx));
        if (open) meet(idx);
        return;
      }
      setTarget(open ? idx : null);
      setWalking(true);
    },
    [walking, less, meet, pos],
  );
  const grid = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!walking) return;
    const dest = park(action);
    const timers = [
      setTimeout(() => setPos([pos[0], 111]), 10),
      setTimeout(() => setPos([dest[0], 111]), 135),
      setTimeout(() => setPos(dest), 405),
      setTimeout(() => {
        setWalking(false);
        if (target !== null) meet(target);
      }, 700),
    ];
    return () => timers.forEach(clearTimeout);
    // Position updates are animation frames, not changes of destination.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walking, action, target]);
  return (
    <div
      className="lg-trail"
      ref={grid}
      role="group"
      tabIndex={0}
      aria-label={t("hand")}
      onKeyDown={(e) => {
        const dx = ["ArrowRight", "ArrowDown"].includes(e.key)
          ? 1
          : ["ArrowUp", "ArrowLeft"].includes(e.key)
            ? -1
            : 0;
        if (dx) {
          e.preventDefault();
          e.stopPropagation();
          grid.current?.focus({ preventScroll: true });
          move(
            ids[(ids.indexOf(action) + dx + ids.length) % ids.length],
            false,
          );
        }
        if (
          (e.key === "Enter" || e.key === " ") &&
          e.target === e.currentTarget
        ) {
          e.preventDefault();
          move(action, true);
        }
      }}
    >
      <div className="lg-scene">
        <Terrain zone={zone} />
        <div className="lg-plaque">
          <MapPin size={18} />
          {t("stages." + zone)}
        </div>
        <div
          className="lg-progress"
          role="img"
          aria-label={t("chapter", { i: zone + 1 })}
        >
          {[0, 1, 2].map((i) => (
            <span key={i} className={i > zone ? "unlit" : ""}>
              <Pixel id="lantern" />
            </span>
          ))}
        </div>
        {ids.map((id) => (
          <button
            type="button"
            key={id}
            aria-label={t("next", { name: animals[id].name })}
            style={point(place(id))}
            className={"lg-wild " + (action === id ? "lg-current" : "")}
            onClick={() => move(id, true)}
          >
            <span className="lg-bubble" aria-hidden="true">
              {id === 0 || id === 1 || id === 7 || id === 8 ? "!" : "?"}
            </span>
            <Pixel id={id} />
          </button>
        ))}
        <div
          style={point(pos)}
          className={"lg-walker " + (walking ? "moving" : "")}
        >
          <Pixel id="pip" />
          {draft.follower !== null && (
            <div className="lg-follower">
              <Pixel id={draft.follower} />
            </div>
          )}
        </div>
      </div>
      <div className="lg-dialog">
        <div className="lg-face">
          <Pixel id="pip" />
        </div>
        <div className="lg-copy">
          <span className="lg-who">Pip</span>
          <p>{tip}</p>
        </div>
        <button
          type="button"
          className="lg-btn primary"
          onClick={() => move(action, true)}
        >
          {t("next", { name: animals[action].name })}
          <ArrowRight />
        </button>
      </div>
    </div>
  );
}
export function Field({
  zone,
  id,
  shape,
  wish,
  pick,
  custom,
}: {
  custom?: boolean;
  zone: number;
  id: number;
  shape: Shape;
  wish?: Lamp;
  pick?: Lamp | null;
}) {
  const { t } = useTranslation("lantern");
  return (
    <div className="lg-scene lg-field">
      <Terrain zone={zone} field />
      {[
        { x: 23, y: 80, who: "pip", lamp: pick },
        { x: 74, y: 74, who: id, lamp: wish },
      ].map((a) => (
        <div
          key={a.who}
          className="lg-actor"
          style={{ left: a.x + "%", top: a.y + "%" }}
        >
          {a.lamp !== undefined && (
            <div className="lg-speech">
              {a.lamp ? (
                <>
                  <Pixel id={a.lamp} />
                  <span>{t(a.lamp)}</span>
                </>
              ) : (
                <span>?</span>
              )}
            </div>
          )}
          <Pixel id={a.who} shape={a.who === id ? shape : undefined} />
          <span className="lg-name">
            {a.who === "pip"
              ? "Pip"
              : custom
                ? t("mixTitle")
                : animals[id].name}
          </span>
        </div>
      ))}
    </div>
  );
}
