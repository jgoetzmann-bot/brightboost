import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useSearchParams } from "react-router-dom";
import { ArrowRight, MessageCircleQuestion } from "lucide-react";
import Link from "@/public/PublicLink";
import { findPublicPage } from "@/public/pages";
import { featuredGames, demoHref } from "@/public/featuredGames";
import PublicHeader from "@/components/home/PublicHeader";
import PublicFooter from "@/components/home/PublicFooter";
import { DemoStage, GameLevels } from "@/components/home/DemoStage";
import { useRenderedLanguage } from "@/components/home/publicEntry";
import { track } from "@/lib/analytics";
import "@/styles/public-entry.css";
import "@/styles/arcade.css";

export default function FeaturedGame() {
  const { t } = useTranslation();
  const player = useRef<HTMLDivElement>(null);
  const language = useRenderedLanguage();
  const { pathname } = useLocation();
  const [params, setParams] = useSearchParams();
  const path = findPublicPage(pathname)?.page.path;
  const game = featuredGames.find((item) => item.path === path);
  const band = params.get("band") === "g3_5" ? "g3_5" : "k2";
  useEffect(() => {
    track({ kind: "demo_page_viewed", source: "direct" });
  }, [game]);
  if (!game) return null;
  const other = game === featuredGames[0] ? featuredGames[1] : featuredGames[0];
  const copy = "arcade." + game.id;
  return (
    <div className="bb-public bb-arcade bb-standalone" data-world={game.id}>
      <PublicHeader renderedLanguage={language} label={t(game.name)} />
      <main>
        <div className="bb-theater" ref={player} tabIndex={-1}>
          <h1 className="sr-only">{t(game.name)}</h1>
          <DemoStage
            standalone
            game={game}
            band={band}
            onChange={(next) => {
              if (next === band) return;
              const query = new URLSearchParams(params);
              if (next === "k2") query.delete("band");
              else query.set("band", next);
              setParams(query, { replace: true });
            }}
          />
        </div>
        <article className="bb-lesson">
          <p className="bb-topic">{t(copy + ".subject")}</p>
          <h2>{t("arcade.how")}</h2>
          <p>{t(copy + ".description")}</p>
          <p>{t(copy + ".play")}</p>
          <h2>{t("arcade.learn")}</h2>
          <GameLevels
            game={game}
            onPlay={() => {
              player.current?.focus({ preventScroll: true });
              window.scrollTo(0, 0);
            }}
          />
          <div role="note">
            <MessageCircleQuestion size={28} aria-hidden="true" />
            <div>
              <strong>{t("arcade.tip")}</strong>
              <p>{t(copy + ".ask")}</p>
            </div>
          </div>
          <div className="bb-game-exits">
            <Link to={demoHref(other, band)}>
              {t("arcade.more", { game: t(other.name) })}{" "}
              <ArrowRight aria-hidden="true" />
            </Link>
            <Link to="/#for-adults">{t("home.secondaryCta")}</Link>
          </div>
        </article>
      </main>
      <PublicFooter />
    </div>
  );
}
