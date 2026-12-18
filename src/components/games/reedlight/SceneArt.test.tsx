import { render } from "@testing-library/react";
import { it, expect } from "vitest";
import { Art } from "./SceneArt";
import { glass, marsh, mapArt, sigil, sym } from "./art";

it("keeps local gradients, walking and water animation hooks across scene changes", () => {
  const { container, rerender } = render(<Art svg={marsh(0, false, false)} />);
  const sprite = () => container.querySelector<SVGElement>(".walkparty")!;
  const start = sprite().style.transform;
  expect(start).toContain("translate");
  rerender(<Art svg={marsh(3, true, true)} />);
  expect(sprite().style.transform).not.toEqual(start);
  expect(container.querySelector("linearGradient#sky")).toBeTruthy();
  expect(container.querySelectorAll(".tadpole")).toHaveLength(4);
  expect(container.querySelector("svg")?.namespaceURI).toBe(
    "http://www.w3.org/2000/svg",
  );
  rerender(<Art svg={glass(3, 1)} />);
  expect(container.querySelector(".floatmark")).toBeTruthy();
  for (const drawing of [mapArt(), sigil, sym("reed")]) {
    rerender(<Art svg={drawing} />);
    expect(container.querySelectorAll("svg")).toHaveLength(1);
    expect(container.querySelector("path")).toBeTruthy();
  }
});

it("only copies the local drawing primitives and discards malformed art", () => {
  const { container, rerender } = render(
    <Art
      svg={
        '<svg><text>unused label</text><path fill="inherit" data-extra="unused" d="M0 0"/></svg>'
      }
    />,
  );
  expect(container.querySelector("text")).toBeNull();
  expect(container.querySelector("path")?.getAttributeNames()).toEqual(["d"]);
  rerender(<Art svg="<svg>" />);
  expect(container.querySelector("svg")).toBeNull();
});
