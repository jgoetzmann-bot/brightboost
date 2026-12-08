/**
 * "Prepare Session" availability contract (K-2 adult support):
 * the link renders ONLY for modules that actually have prep data, so a
 * teacher can never be led to the prep page's "not found" dead end.
 */
import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import PrepareSessionLink from "../PrepareSessionLink";

vi.mock("react-i18next", async () => {
  const { enMock } = await import("@/test/i18nMock");
  return enMock();
});

import {
  STEM_SET_1_IDS,
  STEM_SET_2_IDS,
  STEM_SET_3_IDS,
  HIDDEN_MODULE_SLUGS,
} from "@/constants/stemSets";
const AVAILABLE = new Set(
  [...STEM_SET_1_IDS, ...STEM_SET_2_IDS, ...STEM_SET_3_IDS]
    .map((id) => "k2-stem-" + id)
    .filter((slug) => !HIDDEN_MODULE_SLUGS.has(slug)),
);

function renderLink(slug: string, prepSlugs: Set<string> | null) {
  return render(
    <MemoryRouter>
      <PrepareSessionLink slug={slug} prepSlugs={prepSlugs} />
    </MemoryRouter>,
  );
}

describe("PrepareSessionLink", () => {
  it.each([...AVAILABLE])("links %s to its guide", (slug) => {
    renderLink(slug, AVAILABLE);
    const link = screen.getByRole("link", {
      name: /prepare for this session/i,
    });
    expect(link).toHaveAttribute("href", "/teacher/prep/" + slug);
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("hides the link when the API does not advertise a guide", () => {
    renderLink("k2-stem-tank-trek", new Set());
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("renders nothing for the archived sequencing module", () => {
    renderLink("k2-stem-sequencing", AVAILABLE);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("renders nothing while availability is unknown (loading or failed fetch)", () => {
    renderLink("k2-stem-rhyme-ride", null);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("renders nothing when no module is selected", () => {
    renderLink("", AVAILABLE);
    expect(screen.queryByRole("link")).toBeNull();
  });
});
