import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  staticPublicDocument,
  shellTemplate,
} from "@/test/staticPublicDocument";
import en from "@/locales/en/common.json";

const root = path.resolve(__dirname, "../../..");
const imageUrl = "https://brightboost.org/bright-boost-share-v2.png";

describe("static share metadata before JavaScript", () => {
  const parse = () => staticPublicDocument();

  it("ships a noindex shell without public metadata", () => {
    const doc = new DOMParser().parseFromString(shellTemplate, "text/html");
    expect(
      doc.querySelector('meta[name="robots"]')?.getAttribute("content"),
    ).toBe("noindex");
    expect(
      doc.querySelector(
        'link[rel="canonical"], link[hreflang], #bb-home-schema',
      ),
    ).toBeNull();
  });

  it("keeps the static title and description byte-identical to English home copy", () => {
    const doc = parse();
    expect(doc.title).toBe(en.home.meta.title);
    expect(
      doc.querySelector('meta[name="description"]')?.getAttribute("content"),
    ).toBe(en.home.meta.description);
    expect(doc.querySelectorAll("title")).toHaveLength(1);
    expect(doc.querySelectorAll('meta[name="description"]')).toHaveLength(1);
  });

  it.each([
    ["property", "og:title", en.home.meta.title],
    ["property", "og:description", en.home.meta.description],
    ["property", "og:url", "https://brightboost.org/"],
    ["property", "og:type", "website"],
    ["property", "og:image", imageUrl],
    ["property", "og:image:width", "1200"],
    ["property", "og:image:height", "630"],
    [
      "property",
      "og:image:alt",
      "Bright Boost mascot beside the words A world you build by learning.",
    ],
    ["name", "twitter:card", "summary_large_image"],
    ["name", "twitter:image", imageUrl],
    ["name", "twitter:title", en.home.meta.title],
    ["name", "twitter:description", en.home.meta.description],
    [
      "name",
      "twitter:image:alt",
      "Bright Boost mascot beside the words A world you build by learning.",
    ],
  ])("ships exactly one %s=%s tag", (attribute, name, content) => {
    const tags = parse().querySelectorAll(`meta[${attribute}="${name}"]`);
    expect(tags).toHaveLength(1);
    expect(tags[0].getAttribute("content")).toBe(content);
  });

  it("ships a production canonical without a query or fragment", () => {
    const tags = parse().querySelectorAll('link[rel="canonical"]');
    expect(tags).toHaveLength(1);
    expect(tags[0].getAttribute("href")).toBe("https://brightboost.org/");
  });

  it("includes the owner-confirmed Organization in the raw homepage HTML only", () => {
    const schema = (pathname: string) =>
      staticPublicDocument(pathname).querySelector("#bb-home-schema")
        ?.textContent;
    for (const path of ["/", "/es/"]) {
      expect(JSON.parse(schema(path)!)).toEqual({
        "@context": "https://schema.org",
        "@type": "Organization",
        name: "Bright Boost",
        url: "https://brightboost.org/",
        parentOrganization: {
          "@type": "Organization",
          name: "Bright Bots Initiative",
          nonprofitStatus: "Nonprofit501c3",
        },
      });
    }
    expect(schema("/es/for-teachers")).toBeUndefined();
  });

  it("points to a real 1200 × 630 PNG", () => {
    const png = readFileSync(
      path.join(root, "public/bright-boost-share-v2.png"),
    );
    expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  });
});

it("has title and description keys for every public page in all four locale bundles", async () => {
  const { publicPages } = await import("@/public/pages");
  const { default: i18n, changeLanguage } = await import("@/i18n");
  try {
    for (const lang of ["en", "es", "vi", "zh-CN"]) {
      await changeLanguage(lang);
      for (const page of publicPages) {
        for (const key of [page.title, page.description]) {
          expect(
            i18n.getResource(lang, "translation", key),
            lang + " " + key,
          ).toEqual(expect.any(String));
        }
      }
    }
  } finally {
    await changeLanguage("en");
  }
});
