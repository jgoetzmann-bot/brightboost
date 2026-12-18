// Explicit guest list. Classroom registrations and progress never enter the public catalog.
export const featuredGames = [
  {
    id: "cove",
    path: "/games/qubit-cove",
    name: "qubitCove.title",
    demoId: "qubit_cove_demo",
  },
  {
    id: "grove",
    path: "/games/lantern-grove",
    name: "specialty.lantern.title",
    demoId: "lantern_grove_demo",
  },
] as const;

export type FeaturedGame = (typeof featuredGames)[number];
export const bands = ["k2", "g3_5"] as const;
export type DemoBand = (typeof bands)[number];

export function demoHref(game: FeaturedGame, band: DemoBand) {
  return game.path + (band === "g3_5" ? "?band=g3_5" : "");
}

export function gradeKey(band: DemoBand) {
  return band === "k2" ? "home.bands.k2" : "home.bands.g35";
}
