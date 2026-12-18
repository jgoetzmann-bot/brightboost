import { featuredGames } from "./featuredGames";

export const PUBLIC_SITE_ORIGIN = "https://brightboost.org";
export const PUBLIC_ENTRY_LANGUAGES = ["en", "es"] as const;
export type PublicEntryLanguage = (typeof PUBLIC_ENTRY_LANGUAGES)[number];

function page(path: string, view: string, title: string, description: string) {
  return { path, view, title, description };
}

// Concrete public documents. The router, build and sitemap use this same list.
export const publicPages = [
  page("/", "pages/Index", "home.meta.title", "home.meta.description"),
  page(
    "/for-teachers",
    "pages/ForTeachers",
    "forTeachers.meta.title",
    "forTeachers.meta.description",
  ),
  page(
    "/for-families",
    "pages/ForFamilies",
    "forFamilies.meta.title",
    "forFamilies.meta.description",
  ),
  page(
    "/for-reviewers",
    "pages/ForReviewers",
    "reviewers.title",
    "reviewers.subtitle",
  ),
  page("/parents", "pages/Parents", "parents.docTitle", "parents.subtitle"),
  page(
    "/parents/guide",
    "pages/ParentGuide",
    "parentGuide.docTitle",
    "parentGuide.subtitle",
  ),
  page(
    "/students",
    "pages/AudiencePlaceholder",
    "publicAudience.students",
    "publicAudience.studentsDescription",
  ),
  page(
    "/organizations",
    "pages/AudiencePlaceholder",
    "publicAudience.organizations",
    "publicAudience.organizationsDescription",
  ),
  ...["learner", "classroom", "organization"].map((plan) =>
    page(
      `/plans/${plan}`,
      "pages/PlanDetail",
      `publicPlans.${plan}.title`,
      `publicPlans.${plan}.tagline`,
    ),
  ),
  page(
    "/showcase",
    "pages/ShowcaseMode",
    "showcase.preHeadline",
    "showcase.preSubheadline",
  ),
  ...featuredGames.map(({ id, path }) =>
    page(
      path,
      "pages/FeaturedGame",
      "arcade." + id + ".title",
      "arcade." + id + ".description",
    ),
  ),
  page(
    "/try",
    "pages/TryDemo",
    "home.demo.metaTitle",
    "home.demo.metaDescription",
  ),
  page(
    "/try/great-work",
    "pages/GreatWorkDemo",
    "publicTitles.greatWork",
    "games.greatWork.intro",
  ),
  page(
    "/waterworks",
    "pages/Waterworks",
    "publicTitles.waterworks",
    "waterworks.shell.credit",
  ),
  page(
    "/biome-buddy",
    "pages/BiomeBuddy",
    "publicTitles.biomeBuddy",
    "biomeBuddy.title.intro",
  ),
  page(
    "/biome-buddy/share",
    "pages/BiomeBuddyShare",
    "publicTitles.sharedBuddy",
    "publicTitles.sharedBuddyDescription",
  ),
  page(
    "/biome-buddy/review",
    "pages/BiomeBuddyReview",
    "biomeBuddy.review.title",
    "biomeBuddy.review.intro",
  ),
  page(
    "/pathways/about",
    "components/pathways/PathwaysAbout",
    "publicTitles.pathways",
    "pathways.about.hero.tagline",
  ),
  page(
    "/privacy",
    "pages/PrivacyPolicy",
    "landing.privacy",
    "publicLegal.privacyDescription",
  ),
  page(
    "/terms",
    "pages/TermsOfService",
    "landing.terms",
    "publicLegal.termsDescription",
  ),
  page(
    "/feedback",
    "pages/FeedbackPage",
    "feedbackPage.meta.title",
    "feedbackPage.meta.description",
  ),
  page(
    "/donate",
    "pages/Donate",
    "donatePage.meta.title",
    "donatePage.meta.description",
  ),
];
export type PublicPage = (typeof publicPages)[number];
const byPath = new Map(publicPages.map((entry) => [entry.path, entry]));

export function publicPath(path: string, language: PublicEntryLanguage) {
  return language === "es" ? "/es" + path : path;
}

export function findPublicPage(pathname: string) {
  if (!pathname.startsWith("/") || pathname.includes("//")) return;
  const language: PublicEntryLanguage =
    pathname === "/es" || pathname.startsWith("/es/") ? "es" : "en";
  const base = language === "es" ? pathname.slice(3) || "/" : pathname;
  const entry = byPath.get(base === "/" ? base : base.replace(/\/$/, ""));
  return entry && { page: entry, language };
}

export function publicHref(to: string, language: PublicEntryLanguage) {
  const [pathname] = to.split(/[?#]/, 1);
  const match = findPublicPage(pathname);
  return match
    ? publicPath(match.page.path, language) + to.slice(pathname.length)
    : to;
}

export function alternateUrls(path: string) {
  return {
    en: PUBLIC_SITE_ORIGIN + publicPath(path, "en"),
    es: PUBLIC_SITE_ORIGIN + publicPath(path, "es"),
    "x-default": PUBLIC_SITE_ORIGIN + path,
  };
}
