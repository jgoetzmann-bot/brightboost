import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { useTranslation } from "react-i18next";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it } from "vitest";
import { changeLanguage } from "@/i18n";
import DocumentHead from "../DocumentHead";
import { PublicLocale } from "../PublicLocale";
import PublicLink from "../PublicLink";

function Content() {
  const { t } = useTranslation();
  return (
    <>
      <h1>{t("forTeachers.meta.title")}</h1>
      <PublicLink to="/parents/guide">Guide</PublicLink>
      <PublicLink to="/teacher/signup">Signup</PublicLink>
    </>
  );
}

afterEach(async () => {
  cleanup();
  await changeLanguage("en");
  localStorage.clear();
});

it.each([
  [
    "/for-teachers",
    "es",
    "en",
    "For Teachers — Bright Boost",
    "/parents/guide",
  ],
  [
    "/es/for-teachers",
    "en",
    "es",
    "Para maestros — Bright Boost",
    "/es/parents/guide",
  ],
])(
  "uses %s for content and public links regardless of stored language",
  async (path, stored, lang, title, guide) => {
    await changeLanguage(stored);
    render(
      <MemoryRouter initialEntries={[path]}>
        <PublicLocale>
          <DocumentHead />
          <Content />
        </PublicLocale>
      </MemoryRouter>,
    );
    await waitFor(() =>
      expect(screen.getByRole("heading")).toHaveTextContent(title),
    );
    expect(document.documentElement.lang).toBe(lang);
    expect(
      document.head
        .querySelector('link[rel="canonical"]')
        ?.getAttribute("href"),
    ).toBe("https://brightboost.org" + path);
    expect(screen.getByText("Guide")).toHaveAttribute("href", guide);
    expect(screen.getByText("Signup")).toHaveAttribute(
      "href",
      "/teacher/signup",
    );
    expect(localStorage.getItem("preferredLanguage")).toBe(stored);
  },
);
