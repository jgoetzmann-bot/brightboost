import { describe, expect, it } from "vitest";
import { HIDDEN_MODULE_SLUGS } from "@/constants/stemSets";
import { GAME_COMPONENTS } from "../gameRegistry";

describe("Retired enrichment", () => {
  it("keeps both live game families and drops Data Dash even for a cached module", () => {
    expect(GAME_COMPONENTS.buddy_garden_sort).toBeDefined();
    expect(GAME_COMPONENTS.track_maker).toBeDefined();
    expect(GAME_COMPONENTS.echo_avenue).toBeDefined();
    expect(GAME_COMPONENTS.data_dash_sort_discover).toBeUndefined();
    expect(HIDDEN_MODULE_SLUGS.has("g35-data-dash-sort-discover")).toBe(true);
  });
});
