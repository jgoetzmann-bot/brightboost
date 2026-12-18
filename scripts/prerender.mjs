import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";
import { JSDOM } from "jsdom";

const htmlDocument = JSDOM.fragment().ownerDocument;
const dist = path.resolve("dist");
const template = await readFile(path.join(dist, "index.html"), "utf8");
if (
  !template.includes("<!--bb-head-->") ||
  !template.includes('<div id="root"></div>')
)
  throw new Error("Expected a fresh Vite client build");
const manifest = JSON.parse(
  await readFile(path.join(dist, ".vite/manifest.json"), "utf8"),
);

const sources = JSON.parse(
  await readFile(path.join(dist, ".vite/ssr-manifest.json"), "utf8"),
);
const chunksByFile = new Map(
  Object.values(manifest).map((chunk) => ["/" + chunk.file, chunk]),
);

function stylesFor(...entries) {
  const css = new Set();
  const seen = new Set();
  function visit(id) {
    if (seen.has(id)) return;
    seen.add(id);
    // A module folded into a shared chunk has no source-path manifest entry.
    const file = sources[id]?.find((asset) => chunksByFile.has(asset));
    const chunk = manifest[id] ?? chunksByFile.get(file);
    if (!chunk) throw new Error(`Missing client chunk for ${id}`);
    for (const dep of chunk.imports ?? []) visit(dep);
    for (const file of chunk.css ?? []) css.add(file);
  }
  entries.forEach(visit);
  return [...css]
    .filter((file) => !template.includes(`href="/${file}"`))
    .map((file) => `<link rel="stylesheet" href="/${file}">`)
    .join("\n");
}

// Native links and disclosures work as soon as the HTML arrives. Controls that
// need React become available when the client mounts their event handlers.
function staticBody(html) {
  const fragment = htmlDocument.createElement("template");
  fragment.innerHTML = html;
  for (const control of fragment.content.querySelectorAll(
    "button, input, select, textarea",
  )) {
    control.setAttribute("disabled", "");
  }
  return fragment.innerHTML;
}

// Keep the temporary server bundle within Node's package-resolution tree.
// Only the client build and generated HTML are copied into the nginx image.
const temp = await mkdtemp(path.resolve("node_modules/.bb-prerender-"));
try {
  await build({
    configFile: false,
    mode: process.argv[2] ?? "production",
    logLevel: "warn",
    resolve: {
      alias: { "@": path.resolve("src"), "@shared": path.resolve("shared") },
    },
    esbuild: { jsx: "automatic" },
    build: {
      ssr: "src/public/prerender.tsx",
      outDir: temp,
      copyPublicDir: false,
      rollupOptions: {
        output: {
          entryFileNames: "render.mjs",
          chunkFileNames: "[name]-[hash].mjs",
        },
      },
    },
  });
  const { documentHtml, documents, notFound, gameFiles } = await import(
    pathToFileURL(path.join(temp, "render.mjs"))
  );
  await writeFile(path.join(dist, "app-shell.html"), template);
  const sitemap = [];
  for await (const {
    path: route,
    language,
    urls,
    view,
    body,
    head,
  } of documents(htmlDocument)) {
    const css = stylesFor(
      "src/App.tsx",
      `src/${view}.tsx`,
      ...(view === "pages/TryDemo"
        ? ["src/components/games/PublicTankTrek.tsx"]
        : []),
    );
    const directory = path.join(dist, route);
    await mkdir(directory, { recursive: true });
    await writeFile(
      path.join(directory, "index.html"),
      documentHtml(template, language, head, staticBody(body), css),
    );
    const links = Object.entries(urls).map(
      ([lang, href]) =>
        `    <xhtml:link rel="alternate" hreflang="${lang}" href="${href}"/>`,
    );
    sitemap.push(
      [`  <url><loc>${urls[language]}</loc>`, ...links, "  </url>"].join("\n"),
    );
  }
  await writeFile(
    path.join(dist, "sitemap.xml"),
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
      ...sitemap,
      "</urlset>",
      "",
    ].join("\n"),
  );
  for (const [name, content] of Object.entries(gameFiles())) {
    await writeFile(path.join(dist, name), content);
  }
  const { head, body } = await notFound(htmlDocument);
  await writeFile(
    path.join(dist, "404.html"),
    documentHtml(
      template,
      "en",
      head,
      body,
      stylesFor("src/App.tsx", "src/pages/NotFound.tsx"),
    ),
  );
  await Promise.all(
    ["manifest.json", "ssr-manifest.json"].map((name) =>
      rm(path.join(dist, ".vite", name)),
    ),
  );
  console.log(
    `Prerendered ${sitemap.length} public documents, sitemap.xml, app shell and 404.`,
  );
} finally {
  await rm(temp, { recursive: true, force: true });
}
