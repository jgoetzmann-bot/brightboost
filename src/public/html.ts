import { headKey, type HeadTag } from "./head";

// Text and attributes use the DOM's HTML serializer. JSON-LD is a raw-text
// element, so escape opening angle brackets before emitting its JSON.
export function headHtml(doc: Document, tags: HeadTag[]) {
  return tags
    .map((entry) => {
      const node = doc.createElement(entry.tag);
      node.dataset.bbHead = headKey(entry);
      for (const [name, value] of Object.entries(entry.attrs ?? {})) {
        node.setAttribute(name, value);
      }
      if (entry.text !== undefined) {
        node.textContent =
          entry.tag === "script"
            ? entry.text.replace(/</g, "\\u003c")
            : entry.text;
      }
      return node.outerHTML;
    })
    .join("\n");
}

// Vite has already resolved the client entry and CSS in this template.
export function documentHtml(
  template: string,
  language: string,
  head: string,
  body: string,
  css = "",
) {
  return template
    .replace('lang="en"', () => `lang="${language}"`)
    .replace(/<!--bb-head-->[\s\S]*?<!--\/bb-head-->/, () => head + "\n" + css)
    .replace('<div id="root"></div>', () => `<div id="root">${body}</div>`);
}
