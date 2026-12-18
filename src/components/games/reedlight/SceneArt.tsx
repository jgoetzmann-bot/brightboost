import { useLayoutEffect, useRef } from "react";

// The local drawings in art.ts use only geometry, three gradients and two
// motion styles. Build a fresh SVG with those primitives so the scene retains
// its CSS and animation hooks without inserting an HTML string into the page.
const ns = "http://www.w3.org/2000/svg";
const shapes = new Set([
  "svg",
  "g",
  "defs",
  "linearGradient",
  "stop",
  "circle",
  "ellipse",
  "path",
  "rect",
]);
const geometry = new Set([
  "viewBox",
  "preserveAspectRatio",
  "gradientUnits",
  "offset",
  "class",
  "d",
  "x",
  "y",
  "x2",
  "y2",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "width",
  "height",
  "opacity",
  "transform",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-dasharray",
]);
const paint =
  /^(?:#[a-f0-9]{3,8}|currentColor|none|url\(#(?:sky|lake|dock)\))$/i;

function draw(source: Element): SVGElement {
  const el = document.createElementNS(ns, source.tagName);
  for (const { name, value } of Array.from(source.attributes)) {
    if (
      geometry.has(name) ||
      (name === "id" && /^(sky|lake|dock)$/.test(value)) ||
      (["fill", "stroke", "stop-color"].includes(name) && paint.test(value))
    ) {
      el.setAttribute(name, value);
    } else if (name === "style") {
      const [property, setting] = value.split(":");
      if (
        property === "transform" &&
        /^translate\([\d.]+px,[\d.]+px\)$/.test(setting)
      )
        el.style.transform = setting;
      if (property === "animation-delay" && /^[\d.]+s$/.test(setting))
        el.style.animationDelay = setting;
    }
  }
  for (const child of Array.from(source.children)) {
    if (shapes.has(child.tagName)) el.appendChild(draw(child));
  }
  return el;
}

export function Art({ svg }: { svg: string }) {
  const host = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const root = new DOMParser().parseFromString(
      svg,
      "image/svg+xml",
    ).documentElement;
    const target = host.current;
    if (!target) return;
    target.replaceChildren();
    if (root.tagName === "svg") target.appendChild(draw(root));
  }, [svg]);
  return <span ref={host} aria-hidden="true" className="scene-art" />;
}
