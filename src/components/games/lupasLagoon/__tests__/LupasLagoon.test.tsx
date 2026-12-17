import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "@/i18n";
import LupasLagoon from "../LupasLagoon";
import { fresh, parse, storageKey, type Draft } from "../model";
import { REDUCED_EFFECTS_STORAGE_KEY } from "../../shared/useReducedGameEffects";
import { SOLUTIONS, finishPlace, playTrail } from "./play";

const game = () => screen.getByRole("region", { name: /Lagoon|Laguna/ });
const key = (k: string) =>
  fireEvent.keyDown(game().querySelector(".ll-shell")!, { key: k });
const press = (name: string | RegExp) =>
  fireEvent.click(within(game()).getByRole("button", { name }));
const saved = (scope: string, band: "k2" | "g3_5" = "k2") =>
  parse(localStorage.getItem(storageKey(scope, band)), band);
const store = (scope: string, draft: Draft, band: "k2" | "g3_5" = "k2") =>
  localStorage.setItem(storageKey(scope, band), JSON.stringify(draft));

describe("Lupa's Lagoon screens", () => {
  beforeEach(async () => {
    localStorage.clear();
    // Reduced effects settle each qubit at once, so no timers are involved.
    localStorage.setItem(REDUCED_EFFECTS_STORAGE_KEY, "true");
    await i18n.changeLanguage("en");
  });
  afterEach(() => vi.restoreAllMocks());

  it("puts walking and a first consequence within a few actions", () => {
    render(<LupasLagoon scope="student:a" seed={7} />);
    expect(game()).toHaveTextContent("I’m Lupa! I look at qubits for you.");
    // Two steps left reach Tok; Enter opens the place.
    key("ArrowLeft");
    key("ArrowLeft");
    expect(saved("student:a")!.where).toEqual([3, 8]);
    key("Enter");
    expect(game()).toHaveTextContent("Tok wakes for a 1.");
    press("Send a qubit");
    expect(game()).toHaveTextContent("Lupa sees 0.");
    expect(saved("student:a")!.stops[0].now.bits).toBe("0");
    // One change, then a different result from the same button.
    fireEvent.click(within(game()).getByRole("button", { name: "Flip" }));
    press("Send a qubit");
    expect(game()).toHaveTextContent("Lupa sees 1.");
  });

  it("keeps keyboard focus in the game when an answered question goes away", () => {
    render(<LupasLagoon scope="student:a" seed={7} />);
    key("ArrowLeft");
    key("ArrowLeft");
    key("Enter");
    fireEvent.click(within(game()).getByRole("button", { name: "Flip" }));
    for (let i = 0; i < 3; i++) press("Send a qubit");
    const answer = within(game()).getByRole("button", { name: "Only 1" });
    answer.focus();
    fireEvent.click(answer);
    expect(answer).not.toBeInTheDocument();
    expect(game().querySelector(".ll-shell")).toHaveFocus();
    // Escape still works from there.
    key("Escape");
    expect(game()).toHaveTextContent("Two paths are open.");
  });

  it("will not walk onto a path the tide still covers, and says why", () => {
    render(<LupasLagoon scope="student:a" seed={7} />);
    key("ArrowUp");
    expect(saved("student:a")).toBeNull();
    expect(game()).toHaveTextContent(
      "The tide covers this path. Finish The Landing first.",
    );
    fireEvent.click(
      within(game()).getAllByRole("button", { name: "Go to a place" })[0],
    );
    const falls = within(game()).getByRole("button", { name: /^Flip Falls/ });
    expect(falls).toBeDisabled();
    expect(falls).toHaveTextContent("Finish The Landing first.");
    expect(
      within(game()).getByRole("button", { name: /^The Landing/ }),
    ).toBeEnabled();
  });

  it("answers a wish only through the path and a true claim, then keeps it", () => {
    const { unmount } = render(<LupasLagoon scope="student:a" seed={7} />);
    key("ArrowLeft");
    key("ArrowLeft");
    key("Enter");
    for (let i = 0; i < 3; i++) press("Send a qubit");
    // Three matching readings on the pictured path: a true claim, the wrong path.
    fireEvent.click(within(game()).getByRole("button", { name: "Only 0" }));
    expect(saved("student:a")!.stops[0].solved).toEqual([null]);
    expect(game()).toHaveTextContent("Tok wants something else");
    fireEvent.click(within(game()).getByRole("button", { name: "Flip" }));
    for (let i = 0; i < 3; i++) press("Send a qubit");
    // A wrong claim changes nothing and keeps the path.
    fireEvent.click(within(game()).getByRole("button", { name: "0 or 1" }));
    expect(saved("student:a")!.stops[0].solved).toEqual([null]);
    expect(saved("student:a")!.stops[0].now).toEqual({
      path: "F",
      bits: "111",
    });
    fireEvent.click(within(game()).getByRole("button", { name: "Only 1" }));
    expect(saved("student:a")!.stops[0].solved).toEqual(["F"]);
    expect(game()).toHaveTextContent("Flip turns 0 into 1. Every time.");
    unmount();
    // The same learner comes back to the same trail.
    render(<LupasLagoon scope="student:a" seed={99} />);
    expect(game()).toHaveTextContent("Two paths are open.");
    expect(saved("student:a")!.seed).toBe(7);
  });

  it("keeps one learner's trail apart from another's and from the other band", () => {
    store("student:a", playTrail("k2"));
    const a = render(<LupasLagoon scope="student:a" />);
    expect(game()).toHaveTextContent("Every lamp is lit!");
    a.unmount();
    const b = render(<LupasLagoon scope="student:b" seed={3} />);
    expect(game()).toHaveTextContent("Let’s wake Tok.");
    b.unmount();
    render(<LupasLagoon scope="student:a" band="g3_5" seed={3} />);
    expect(game()).toHaveTextContent("Let’s wake Tok.");
    expect(saved("student:a")!.stops[6].solved).toHaveLength(2);
  });

  it("starts fresh from a damaged draft and says the device is not saving", () => {
    localStorage.setItem(storageKey("student:a", "k2"), '{"v":1,"seed":"x"}');
    render(<LupasLagoon scope="student:a" seed={5} />);
    expect(game()).toHaveTextContent("Let’s wake Tok.");
    expect(game()).toHaveTextContent("This device is not saving your trail.");
    key("ArrowLeft");
    expect(saved("student:a")!.where).toEqual([4, 8]);
    expect(game()).not.toHaveTextContent(
      "This device is not saving your trail.",
    );
  });

  it("keeps playing when the device refuses to store the trail", () => {
    const setItem = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("quota");
      });
    render(<LupasLagoon scope="student:a" seed={7} />);
    key("ArrowLeft");
    expect(setItem).toHaveBeenCalled();
    expect(game()).toHaveTextContent("This device is not saving your trail.");
    key("ArrowLeft");
    key("Enter");
    press("Send a qubit");
    expect(game()).toHaveTextContent("Lupa sees 0.");
  });

  it("reports a failed save, keeps the trail, and credits a retry once", async () => {
    store("student:a", playTrail("k2"));
    let resolve!: (ok: boolean) => void;
    const onComplete = vi
      .fn()
      .mockResolvedValueOnce(false)
      .mockImplementationOnce(() => new Promise<boolean>((r) => (resolve = r)));
    render(<LupasLagoon scope="student:a" onComplete={onComplete} />);
    const finish = () =>
      within(game()).getByRole("button", {
        name: /Finish adventure|Saving|Adventure complete/,
      });
    // No reflection yet, so nothing can be sent.
    expect(finish()).toBeDisabled();
    press("When Lupa looked");
    await act(async () => {
      fireEvent.click(finish());
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(within(game()).getByRole("alert")).toHaveTextContent(
      "Your adventure was not saved. Your trail is still here.",
    );
    expect(saved("student:a")!.credited).toBe(false);
    expect(game()).toHaveTextContent("Every lamp is lit!");
    // Retry: a second tap while the save is in flight sends nothing more.
    fireEvent.click(finish());
    fireEvent.click(finish());
    expect(onComplete).toHaveBeenCalledTimes(2);
    expect(finish()).toHaveTextContent("Saving…");
    await act(async () => resolve(true));
    expect(finish()).toHaveTextContent("Adventure complete");
    expect(finish()).toBeDisabled();
    expect(saved("student:a")!.credited).toBe(true);
    expect(onComplete.mock.calls[1][0]).toMatchObject({
      gameKey: "lupas_lagoon",
      score: 1,
      total: 1,
      roundsCompleted: 7,
      gameSpecific: { v: 1, band: "k2", reflection: "peek" },
    });
    expect(onComplete.mock.calls[1][0]).toEqual(onComplete.mock.calls[0][0]);
  });

  it("stays complete after a reload and sends nothing more", () => {
    store("student:a", {
      ...playTrail("k2"),
      reflection: "order",
      credited: true,
    });
    const onComplete = vi.fn().mockResolvedValue(true);
    render(<LupasLagoon scope="student:a" onComplete={onComplete} />);
    const done = within(game()).getByRole("button", {
      name: "Adventure complete",
    });
    expect(done).toBeDisabled();
    fireEvent.click(done);
    expect(onComplete).not.toHaveBeenCalled();
    // Changing the reflection afterwards does not reopen the send.
    press("When Lupa looked");
    expect(
      within(game()).getByRole("button", { name: "Adventure complete" }),
    ).toBeDisabled();
  });

  it("treats a thrown save like a failed one", async () => {
    store("student:a", playTrail("k2"));
    const onComplete = vi.fn().mockRejectedValue(new Error("offline"));
    render(<LupasLagoon scope="student:a" onComplete={onComplete} />);
    press("The order of the stones");
    await act(async () => {
      press("Finish adventure");
    });
    expect(within(game()).getByRole("alert")).toBeInTheDocument();
    expect(saved("student:a")!.credited).toBe(false);
  });

  it("never credits a preview", () => {
    store("staff-preview:t", playTrail("g3_5"), "g3_5");
    const onComplete = vi.fn();
    render(
      <LupasLagoon
        scope="staff-preview:t"
        band="g3_5"
        preview
        onComplete={onComplete}
      />,
    );
    expect(game()).toHaveTextContent("Preview · no classroom credit");
    press("The order of the stones");
    expect(
      within(game()).queryByRole("button", { name: "Finish adventure" }),
    ).toBeNull();
    expect(
      within(game()).getByRole("button", { name: "Make my own trail" }),
    ).toBeEnabled();
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("lets K–2 change one stone at a time and take the change back", () => {
    const d = playTrail("k2");
    store("student:a", { ...d, where: [1, 6] });
    render(<LupasLagoon scope="student:a" />);
    key("Enter");
    expect(game()).toHaveTextContent("Noria’s wheel turns on 1.");
    fireEvent.click(within(game()).getByRole("button", { name: /Spot 2/ }));
    fireEvent.click(within(game()).getByRole("button", { name: "Flip" }));
    expect(game()).toHaveTextContent("One change at a time.");
    fireEvent.click(within(game()).getByRole("button", { name: /Spot 3/ }));
    expect(within(game()).getByRole("button", { name: "Flip" })).toBeDisabled();
    press("Undo change");
    expect(game()).not.toHaveTextContent("One change at a time.");
    expect(saved("student:a")!.stops[1].now).toEqual(d.stops[1].now);
  });

  it("asks grades 3–5 to forecast before the first qubit and to defend the claim", () => {
    render(<LupasLagoon scope="student:a" band="g3_5" seed={7} />);
    key("ArrowLeft");
    key("ArrowLeft");
    key("Enter");
    expect(
      within(game()).getByRole("button", { name: "Send a qubit" }),
    ).toBeDisabled();
    expect(game()).toHaveTextContent(
      "Before we send: what can this path show?",
    );
    fireEvent.click(within(game()).getByRole("button", { name: "Only 0" }));
    press("Send a qubit");
    press("Send 7 more");
    expect(saved("student:a", "g3_5")!.stops[0].now.bits).toBe("00000000");
    fireEvent.click(within(game()).getByRole("button", { name: "Only 0" }));
    expect(game()).toHaveTextContent("What is your evidence?");
    press("My count shows both 0 and 1.");
    expect(game()).toHaveTextContent("That does not fit.");
    press("These stones leave one ending.");
    expect(game()).toHaveTextContent("Tok wants something else");
  });

  it("lets the learner tell Lupa when to look, and remembers the answer", () => {
    // The first four places are done; Peek Point still shows Swirl, gap, Swirl.
    let d = fresh("k2", 1);
    for (let i = 0; i < 4; i++) d = finishPlace(d, "k2", i, SOLUTIONS.k2[i]);
    store("student:a", { ...d, where: [1, 2] });
    render(<LupasLagoon scope="student:a" />);
    key("Enter");
    expect(game()).toHaveTextContent("A swirled qubit! Can I peek here?");
    press("Not yet");
    expect(game()).toHaveTextContent("I’ll wait until the end.");
    expect(saved("student:a")!.asked).toEqual({ wait: 1, peek: 0 });
    expect(saved("student:a")!.stops[4].now.path).toBe("S_S");
    press(/^Lupa/);
    expect(game()).toHaveTextContent("You asked Lupa to wait.");
  });

  it("keeps the learner's own trail and its revision side by side", () => {
    store("student:a", { ...playTrail("k2"), reflection: "order" });
    render(<LupasLagoon scope="student:a" />);
    press("Make my own trail");
    fireEvent.click(within(game()).getByRole("button", { name: "Swirl" }));
    press("Keep my trail");
    expect(saved("student:a")!.made).toMatchObject({
      first: "S___",
      latest: "S___",
    });
    fireEvent.click(within(game()).getByRole("button", { name: /Spot 2/ }));
    fireEvent.click(within(game()).getByRole("button", { name: "Flip" }));
    press("Keep my trail");
    expect(saved("student:a")!.made).toMatchObject({
      first: "S___",
      latest: "SF__",
    });
    // Showing a friend hides the count until they have answered.
    press("Send a qubit");
    press("Show a friend");
    expect(game()).toHaveTextContent("Friend, look at the stones.");
    fireEvent.click(within(game()).getByRole("button", { name: "0 or 1" }));
    expect(game()).toHaveTextContent("Your friend said: 0 or 1");
    // The model's answer appears only after the friend has predicted and qubits are sent.
    expect(game()).not.toHaveTextContent("These stones can show");
    for (let i = 0; i < 3; i++) press("Send a qubit");
    expect(game()).toHaveTextContent("These stones can show: 0 or 1.");
  });

  it("speaks Spanish throughout and falls back to English for other locales", async () => {
    await i18n.changeLanguage("es");
    const { unmount } = render(<LupasLagoon scope="student:a" seed={7} />);
    expect(game()).toHaveTextContent("La Laguna de Lupa");
    expect(game()).toHaveTextContent("Vamos a despertar a Tok.");
    key("ArrowLeft");
    key("ArrowLeft");
    key("Enter");
    press("Enviar un cúbit");
    expect(game()).toHaveTextContent("Lupa ve un 0.");
    expect(game()).not.toHaveTextContent(/Send|Flip|Spot|Keep this/);
    unmount();
    await i18n.changeLanguage("vi");
    render(<LupasLagoon scope="student:v" seed={7} />);
    expect(game()).toHaveTextContent("Lupa’s Lagoon");
    expect(game()).not.toHaveTextContent("wonder.");
  });
});
