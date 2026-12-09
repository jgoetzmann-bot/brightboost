import { PassThrough } from "node:stream";
import { renderToPipeableStream } from "react-dom/server";
import { Routes } from "react-router-dom";
import { StaticRouter } from "react-router-dom/server";
import i18n from "@/i18n";
import NotFound from "@/pages/NotFound";
import { publicRoutes } from "./routes";
import { publicHead, shellTags } from "./head";
import { headHtml } from "./html";
import {
  alternateUrls,
  PUBLIC_ENTRY_LANGUAGES,
  publicPages,
  publicPath,
} from "./pages";

function renderBody(element: React.ReactElement): Promise<string> {
  // Wait for React.lazy (including suspense boundaries inside the games).
  // A render error fails the build instead of publishing a loading state.
  return new Promise((resolve, reject) => {
    const output = new PassThrough();
    output.setEncoding("utf8");
    let html = "";
    output.on("data", (part) => {
      html += part;
    });
    output.on("end", () => resolve(html));
    output.on("error", reject);
    const stream = renderToPipeableStream(element, {
      onAllReady() {
        stream.pipe(output);
      },
      onError: reject,
    });
  });
}

export { documentHtml } from "./html";

export async function* documents(doc: Document) {
  for (const page of publicPages) {
    const urls = alternateUrls(page.path);
    for (const language of PUBLIC_ENTRY_LANGUAGES) {
      await i18n.changeLanguage(language);
      const path = publicPath(page.path, language);
      const tags = publicHead(page, language, i18n.getFixedT(language));
      let body;
      try {
        body = await renderBody(
          <StaticRouter location={path}>
            <div className="app">
              <Routes>{publicRoutes()}</Routes>
            </div>
          </StaticRouter>,
        );
      } catch (error) {
        throw new Error(
          `Prerender failed for ${path}: ${error instanceof Error ? error.stack : error}`,
        );
      }
      yield {
        path,
        language,
        urls,
        view: page.view,
        body,
        head: headHtml(doc, tags),
      };
    }
  }
}

export async function notFound(doc: Document) {
  await i18n.changeLanguage("en");
  const body = await renderBody(
    <StaticRouter location="/404">
      <NotFound />
    </StaticRouter>,
  );
  return {
    body,
    head: headHtml(doc, [
      { tag: "title", text: i18n.t("notFound.pageNotFound", { lng: "en" }) },
      shellTags[1],
    ]),
  };
}
