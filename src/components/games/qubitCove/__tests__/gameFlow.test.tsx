import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { enMock } from "@/test/i18nMock";
import QubitCoveGame from "../QubitCoveGame";

vi.mock("react-i18next", () => enMock());
vi.mock("../scene", () => ({
  createCoveRenderer: () => ({ draw: () => {} }),
}));

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));

it("keeps page scrolling available until the embedded game has keyboard focus", () => {
  const { rerender } = render(<QubitCoveGame storageScope="guest" embedded />);
  const field = screen.getByRole("img", {
    name: "Qubit Cove island playground",
  });
  const arrow = { code: "ArrowDown", key: "ArrowDown", cancelable: true };
  expect(fireEvent.keyDown(document.body, arrow)).toBe(true);
  field.focus();
  expect(fireEvent.keyDown(field, arrow)).toBe(false);
  expect(fireEvent.keyDown(field, { code: "Space", cancelable: true })).toBe(
    false,
  );
  field.blur();
  expect(fireEvent.keyDown(document.body, arrow)).toBe(true);
  rerender(<QubitCoveGame storageScope="student" />);
  expect(fireEvent.keyDown(document.body, arrow)).toBe(false);
});

function visit(name: string) {
  click("Island map");
  click(new RegExp(`Ride to ${name}`));
  click("Use beacon");
}

it("accepts repeated chance outcomes, requires all three discoveries and retries a failed save", async () => {
  const onReplay = vi.fn();
  const finish = vi
    .fn()
    .mockResolvedValueOnce(false)
    .mockResolvedValueOnce(true);
  const random = vi.spyOn(Math, "random").mockReturnValue(0.2);
  try {
    render(
      <QubitCoveGame
        storageScope="explorer"
        onComplete={finish}
        onReplay={onReplay}
      />,
    );
    visit("Chance Harbor");
    for (let round = 0; round < 3; round++) {
      click(round ? "Prepare a fresh qubit" : "Prepare qubit");
      click("Measure");
    }
    const readings = within(screen.getByRole("dialog")).getAllByRole(
      "listitem",
    );
    expect(readings.map((item) => item.textContent)).toEqual(["0", "0", "0"]);
    click("Only 0");
    expect(screen.getByText(/Look at how you set up/)).toBeVisible();
    click("0 or 1");
    click("Back to the cove");
    expect(
      screen.queryByRole("button", { name: "Finish adventure" }),
    ).toBeNull();
    for (const [name, answer] of [
      ["One Peak", "Only 1"],
      ["Zero Garden", "Only 0"],
    ]) {
      visit(name);
      click("Prepare qubit");
      click("Measure");
      click(answer);
      click("Back to the cove");
    }
    expect(
      screen.getByRole("heading", { name: "The lighthouse is shining!" }),
    ).toBeVisible();
    expect(finish).not.toHaveBeenCalled();
    click("Finish adventure");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /could not be saved/,
    );
    click("Finish adventure");
    expect(
      await screen.findByRole("button", { name: /Adventure complete/i }),
    ).toBeDisabled();
    expect(finish).toHaveBeenCalledTimes(2);
    expect(finish.mock.calls[1][0]).toMatchObject({
      gameKey: "qubit_cove",
      score: 3,
      total: 3,
      roundsCompleted: 3,
    });
    expect(onReplay).not.toHaveBeenCalled();
    click("Play again");
    expect(onReplay).toHaveBeenCalledOnce();
    expect(
      screen.queryByRole("button", { name: "Finish adventure" }),
    ).toBeNull();
    visit("Chance Harbor");
    expect(button("Prepare qubit")).toBeVisible();
  } finally {
    random.mockRestore();
  }
});

it("uses the actual sample fraction and a claim about a fresh preparation before lighting each upper beacon", async () => {
  const finish = vi.fn().mockResolvedValue(true);
  const random = vi.spyOn(Math, "random").mockReturnValue(0.2);
  try {
    render(
      <QubitCoveGame storageScope="upper" band="g3_5" onComplete={finish} />,
    );
    for (const [name, claim, n, ones] of [
      ["Chance Harbor", "0 and 1 are equally likely.", 8, 0],
      ["Zero Garden", "Always 0", 3, 0],
      ["One Peak", "Always 1", 3, 3],
    ] as const) {
      visit(name);
      if (name === "Chance Harbor")
        expect(screen.getByText(/Try 8 times/)).toBeVisible();
      expect(screen.queryByRole("button", { name: "Measure" })).toBeNull();
      click("Only 1");
      for (let i = 0; i < n; i++) {
        click(i ? "Prepare a fresh qubit" : "Prepare qubit");
        click("Measure");
      }
      expect(
        within(screen.getByRole("dialog")).getAllByRole("listitem"),
      ).toHaveLength(n);
      if (name === "Chance Harbor") {
        click("1/8");
        expect(screen.getByText(/Count the 1s/)).toBeVisible();
        expect(
          screen.queryByRole("button", { name: /equally likely/ }),
        ).toBeNull();
      }
      click(ones + "/" + n);
      click(new RegExp(claim));
      click("Back to the cove");
    }
    click("Finish adventure");
    await screen.findByRole("button", { name: "Adventure complete" });
    expect(finish).toHaveBeenCalledTimes(1);
  } finally {
    random.mockRestore();
  }
});
