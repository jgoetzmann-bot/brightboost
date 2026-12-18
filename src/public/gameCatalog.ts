import type { TFunction } from "i18next";
import {
  bands,
  demoHref,
  featuredGames,
  gradeKey,
  type FeaturedGame,
} from "./featuredGames";
import {
  PUBLIC_SITE_ORIGIN,
  publicPath,
  type PublicEntryLanguage,
} from "./pages";

export function publicGame(
  game: FeaturedGame,
  language: PublicEntryLanguage,
  t: TFunction,
) {
  const url = PUBLIC_SITE_ORIGIN + publicPath(game.path, language);
  const base = "arcade." + game.id;
  return {
    "@context": "https://schema.org",
    "@type": ["VideoGame", "LearningResource"],
    name: t(game.name),
    url,
    description: t(base + ".description"),
    inLanguage: language,
    isAccessibleForFree: true,
    gamePlatform: "Web browser",
    publisher: {
      "@type": "Organization",
      name: "Bright Boost",
      url: PUBLIC_SITE_ORIGIN + "/",
    },
    learningResourceType: t("arcade.resource"),
    about: { "@type": "Thing", name: t(base + ".subject") },
    educationalLevel: bands.map((band) => t(gradeKey(band))),
    teaches: bands.map((band) => t(base + "." + band)),
  };
}

export function gameList(language: PublicEntryLanguage, t: TFunction) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: t("arcade.guides"),
    itemListElement: featuredGames.map((game, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: t(game.name),
      url: PUBLIC_SITE_ORIGIN + publicPath(game.path, language),
    })),
  };
}

// Export the same objectives and playable links as the rendered pages, with no JS dependency.
export function catalogEntries(language: PublicEntryLanguage, t: TFunction) {
  return featuredGames.map((game) => {
    const data = publicGame(game, language, t);
    return {
      name: data.name,
      language,
      url: data.url,
      subject: data.about.name,
      description: data.description,
      free: data.isAccessibleForFree,
      requiresAccount: false,
      platform: data.gamePlatform,
      levels: bands.map((band, index) => ({
        grades: data.educationalLevel[index],
        teaches: data.teaches[index],
        play: PUBLIC_SITE_ORIGIN + publicPath(demoHref(game, band), language),
      })),
    };
  });
}
