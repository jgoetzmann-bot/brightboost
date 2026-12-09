import { readFileSync } from "node:fs";
import path from "node:path";
import i18n from "@/i18n";
import { findPublicPage } from "@/public/pages";
import { publicHead } from "@/public/head";
import { documentHtml, headHtml } from "@/public/html";

export const shellTemplate = readFileSync(
  path.resolve(__dirname, "../../index.html"),
  "utf8",
);
export function staticPublicDocument(pathname = "/") {
  const { page, language } = findPublicPage(pathname)!;
  const tags = publicHead(page, language, i18n.getFixedT(language));
  const head = headHtml(document, tags);
  return new DOMParser().parseFromString(
    documentHtml(shellTemplate, language, head, ""),
    "text/html",
  );
}
