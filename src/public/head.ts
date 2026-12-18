import type { TFunction } from "i18next";
import {
  alternateUrls,
  PUBLIC_SITE_ORIGIN,
  type PublicEntryLanguage,
  type PublicPage,
} from "./pages";

import { featuredGames } from "./featuredGames";
import { gameList, publicGame } from "./gameCatalog";

const organization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Bright Boost",
  url: PUBLIC_SITE_ORIGIN + "/",
  parentOrganization: {
    "@type": "Organization",
    name: "Bright Bots Initiative",
    nonprofitStatus: "Nonprofit501c3",
  },
};

export type HeadTag = {
  tag: "title" | "meta" | "link" | "script";
  attrs?: Record<string, string>;
  text?: string;
};

export const shellTags: HeadTag[] = [
  { tag: "title", text: "Bright Boost" },
  { tag: "meta", attrs: { name: "robots", content: "noindex" } },
];

export function publicHead(
  page: PublicPage,
  language: PublicEntryLanguage,
  t: TFunction,
  search = "",
): HeadTag[] {
  const urls = alternateUrls(page.path);
  const cove =
    page.path === "/try" &&
    new URLSearchParams(search).get("game") === "qubit_cove";
  const title = t(cove ? "publicTitles.qubitCove" : page.title);
  const description = t(cove ? "qubitCove.goal" : page.description);
  const image = PUBLIC_SITE_ORIGIN + "/bright-boost-share-v2.png";
  const alt = t("home.meta.imageAlt");
  const meta = (name: string, content: string): HeadTag => ({
    tag: "meta",
    attrs: { [name.startsWith("og:") ? "property" : "name"]: name, content },
  });
  const tags: HeadTag[] = [
    { tag: "title", text: title },
    meta("description", description),
    meta("og:title", title),
    meta("og:description", description),
    meta("og:url", urls[language]),
    meta("og:type", "website"),
    meta("og:image", image),
    meta("og:image:width", "1200"),
    meta("og:image:height", "630"),
    meta("og:image:alt", alt),
    meta("twitter:card", "summary_large_image"),
    meta("twitter:title", title),
    meta("twitter:description", description),
    meta("twitter:image", image),
    meta("twitter:image:alt", alt),
    { tag: "link", attrs: { rel: "canonical", href: urls[language] } },
    ...Object.entries(urls).map(
      ([hrefLang, href]): HeadTag => ({
        tag: "link",
        attrs: { rel: "alternate", hrefLang, href },
      }),
    ),
  ];
  if (page.path === "/")
    tags.push({
      tag: "script",
      attrs: { id: "bb-home-schema", type: "application/ld+json" },
      text: JSON.stringify(organization),
    });
  const game = featuredGames.find((entry) => entry.path === page.path);
  if (page.path === "/" || game) {
    tags.push({
      tag: "link",
      attrs: {
        rel: "describedby",
        type: "application/json",
        href: PUBLIC_SITE_ORIGIN + "/games.json",
      },
    });
    tags.push({
      tag: "script",
      attrs: { id: "bb-game-schema", type: "application/ld+json" },
      text: JSON.stringify(
        game ? publicGame(game, language, t) : gameList(language, t),
      ),
    });
  }
  return tags;
}

export function headKey({ tag, attrs = {} }: HeadTag) {
  return (
    attrs.name ||
    attrs.property ||
    attrs.hrefLang ||
    attrs.rel ||
    attrs.id ||
    tag
  );
}
