import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { K2InstructionPilot } from "@/components/activities/InstructionPilot";
import GameShell from "../shared/GameShell";

vi.mock("react-i18next", async () => {
  const { enMock } = await import("@/test/i18nMock");
  return enMock();
});

vi.mock("@/components/activities/ActivityHeader", () => ({
  default: ({ title }: { title: string }) => <div>{title}</div>,
}));

vi.mock("@/hooks/usePersonalBest", () => ({
  usePersonalBest: () => null,
}));

describe("GameShell accessibility", () => {
  afterEach(() => vi.unstubAllGlobals());

  beforeEach(() => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockReturnValue({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    );
  });

  it("lets pilot learners replay instructions during a game and stops when help closes", async () => {
    const user = userEvent.setup();
    const speak = vi.fn();
    const cancel = vi.fn();
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        constructor(public text: string) {}
      },
    );
    vi.stubGlobal("speechSynthesis", {
      getVoices: () => [{ lang: "en-US", localService: true }],
      speak,
      cancel,
    });
    render(
      <K2InstructionPilot.Provider value>
        <GameShell
          gameKey="tank_trek"
          title="Tank Trek"
          onComplete={() => {}}
          briefing={{ title: "Mission", story: "Story", icon: "🤖" }}
        >
          {() => <input aria-label="Plan" />}
        </GameShell>
      </K2InstructionPilot.Provider>,
    );
    const listen = () => screen.getByRole("button", { name: "Listen" });
    expect(speak).not.toHaveBeenCalled();
    await user.click(listen());
    await user.click(screen.getByRole("button", { name: /start mission/i }));
    expect(cancel).toHaveBeenCalledTimes(1);
    const plan = screen.getByRole("textbox");
    await user.type(plan, "forward");
    const help = screen.getByText(/how to play/i, { selector: "summary" });
    await user.click(help);
    expect(speak).toHaveBeenCalledTimes(1);
    await user.click(await screen.findByRole("button", { name: "Listen" }));
    expect(speak.mock.calls[1][0].text).toEqual(speak.mock.calls[0][0].text);
    await user.click(help);
    await vi.waitFor(() => expect(cancel).toHaveBeenCalledTimes(2));
    expect(plan).toHaveValue("forward");
  });

  it("renders control instructions on briefing and focuses start/results headings", async () => {
    const user = userEvent.setup();

    render(
      <GameShell
        gameKey="access-test"
        title="Access Test"
        onComplete={() => {}}
        briefing={{
          title: "Mission",
          story: "Story",
          icon: "🎮",
          controlInstructions: {
            keyboard: ["Use Tab and Enter."],
            buttons: ["Choose an action."],
          },
        }}
      >
        {({ onFinish }) => (
          <button
            type="button"
            onClick={() =>
              onFinish({
                gameKey: "access-test",
                score: 1,
                total: 1,
                streakMax: 1,
                roundsCompleted: 1,
              })
            }
          >
            finish
          </button>
        )}
      </GameShell>,
    );

    // enMock resolves the key against en/common.json — "Start Mission".
    const startButton = screen.getByRole("button", { name: /start mission/i });
    expect(startButton).toHaveFocus();
    expect(screen.getByText("Use Tab and Enter.")).toBeInTheDocument();

    await user.click(startButton);
    expect(
      screen.getByRole("region", { name: /access test game area/i }),
    ).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "finish" }));
    expect(screen.getByRole("heading", { name: /amazing/i })).toHaveFocus();
  });
});
