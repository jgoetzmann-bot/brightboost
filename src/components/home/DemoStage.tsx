import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Check, Maximize2, Play } from "lucide-react";
import Link from "@/public/PublicLink";
import {
  bands,
  gradeKey,
  demoHref,
  type DemoBand,
  type FeaturedGame,
} from "@/public/featuredGames";
import PublicDemo from "./PublicDemo";

type Props = {
  game: FeaturedGame;
  band: DemoBand;
  onChange: (band: DemoBand) => void;
  onReady?: () => void;
  standalone?: boolean;
};

/** The grade buttons keep focus as the single active play session changes. */
export function DemoStage({
  game,
  band,
  onChange,
  onReady,
  standalone,
}: Props) {
  const { t } = useTranslation();
  const upper = useRef<HTMLButtonElement>(null);
  return (
    <div className="bb-stage" data-world={game.id}>
      <div className="bb-toolbar">
        <div role="group" aria-label={t("arcade.grade")} className="bb-levels">
          {bands.map((option) => (
            <button
              type="button"
              key={option}
              ref={option === "g3_5" ? upper : null}
              aria-pressed={band === option}
              onClick={() => onChange(option)}
            >
              {band === option && (
                <Check aria-hidden="true" size={17} strokeWidth={3.5} />
              )}
              {t(gradeKey(option))}
            </button>
          ))}
        </div>
        {!standalone && (
          <Link
            to={demoHref(game, band)}
            className="bb-expand"
            aria-label={t("home.demo.fullScreen")}
            title={t("home.demo.fullScreen")}
          >
            <Maximize2 size={19} aria-hidden="true" />
            <span>{t("home.demo.fullScreen")}</span>
          </Link>
        )}
      </div>
      <PublicDemo
        key={game.id + band}
        game={game}
        band={band}
        standalone={standalone}
        onReady={onReady}
        onAdvance={() => {
          onChange("g3_5");
          upper.current?.focus();
        }}
      />
    </div>
  );
}

export function GameLevels({
  game,
  onPlay,
}: {
  game: FeaturedGame;
  onPlay?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <ul className="bb-learning">
      {bands.map((band) => (
        <li key={band}>
          <Link
            to={demoHref(game, band)}
            onClick={(event) => {
              if (
                !event.metaKey &&
                !event.ctrlKey &&
                !event.shiftKey &&
                !event.altKey &&
                event.button === 0
              )
                onPlay?.();
            }}
            aria-label={t("arcade.start", {
              game: t(game.name),
              grade: t(gradeKey(band)),
            })}
          >
            <Play size={14} fill="currentColor" aria-hidden="true" />
            {t(gradeKey(band))}
          </Link>
          <p>{t("arcade." + game.id + "." + band)}</p>
        </li>
      ))}
    </ul>
  );
}
