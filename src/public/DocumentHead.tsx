import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { findPublicPage } from "./pages";
import { headKey, publicHead, shellTags, type HeadTag } from "./head";

// Only manage tags owned by this app. Scripts, preloads and styles installed
// by Vite or the browser never take part in a route transition.
function applyHead(tags: HeadTag[]) {
  const existing = new Map(
    [
      ...document.head.querySelectorAll<HTMLElement>("title, [data-bb-head]"),
    ].map((node) => [node.dataset.bbHead ?? "title", node] as const),
  );
  const undo: (() => void)[] = [];
  for (const entry of tags) {
    const key = headKey(entry);
    let node = existing.get(key);
    if (node) {
      existing.delete(key);
    } else {
      const created = document.createElement(entry.tag);
      created.dataset.bbHead = key;
      document.head.append(created);
      undo.push(() => created.remove());
      node = created;
    }
    const element = node;
    for (const [attr, value] of Object.entries(entry.attrs ?? {})) {
      const old = element.getAttribute(attr);
      if (old === value) continue;
      element.setAttribute(attr, value);
      undo.push(() =>
        old === null
          ? element.removeAttribute(attr)
          : element.setAttribute(attr, old),
      );
    }
    if (entry.text !== undefined && element.textContent !== entry.text) {
      const old = element.textContent;
      element.textContent = entry.text;
      undo.push(() => {
        element.textContent = old;
      });
    }
  }
  for (const node of existing.values()) {
    const next = node.nextSibling;
    node.remove();
    undo.push(() =>
      document.head.insertBefore(
        node,
        next?.parentNode === document.head ? next : null,
      ),
    );
  }
  return () => undo.reverse().forEach((restore) => restore());
}

export default function DocumentHead() {
  const { pathname, search } = useLocation();
  const { t, i18n } = useTranslation();
  const match = findPublicPage(pathname);
  const page = match?.page;
  const language = match?.language;
  const current = i18n.resolvedLanguage || i18n.language || "en";
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.getAttribute("lang");
    // These older entry pages fall back to English for the two app-only locales.
    const lang =
      page &&
      (current === "vi" || current === "zh-CN") &&
      [
        "pages/Index",
        "pages/ForTeachers",
        "pages/ForFamilies",
        "pages/Donate",
        "pages/FeedbackPage",
        "pages/GreatWorkDemo",
        "pages/TryDemo",
        "pages/FeaturedGame",
        "pages/BiomeBuddy",
        "pages/BiomeBuddyReview",
        "pages/BiomeBuddyShare",
      ].includes(page.view)
        ? "en"
        : current;
    root.lang = lang;
    const undo = applyHead(
      page && language ? publicHead(page, language, t, search) : shellTags,
    );
    return () => {
      undo();
      if (previous === null) root.removeAttribute("lang");
      else root.lang = previous;
    };
  }, [page, language, current, search, t]);

  useEffect(() => {
    if (page && !window.location.hash)
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [page]);
  return null;
}
