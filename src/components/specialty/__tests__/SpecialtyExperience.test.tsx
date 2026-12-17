import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi, describe, it, expect } from "vitest";
import { SpecialtyExperience } from "../SpecialtyExperience";
import en from "@/locales/en/common.json";
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options: Record<string, unknown> = {}) => {
      let value: unknown = en;
      for (const k of key.split("."))
        value = (value as Record<string, unknown>)?.[k];
      return String(value ?? key).replace(/\{\{(\w+)\}\}/g, (_, k) =>
        String(options[k] ?? k),
      );
    },
  }),
}));
const ready = { unlocked: true, specialty: null, completed: 5, required: 5 };
describe("Specialty choice", () => {
  it("previews all three without saving, then confirms exactly one choice", async () => {
    const choose = vi.fn().mockResolvedValue(undefined);
    render(
      <MemoryRouter>
        <SpecialtyExperience data={ready} onChoose={choose} />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("radio", { name: /pattern finder/i }));
    expect(screen.getByText("Your own discovery lab")).toBeInTheDocument();
    expect(choose).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole("radio", { name: /possibility explorer/i }),
    );
    expect(screen.getByText("A world of possibilities")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Choose Quantum" }));
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "does not yet support switching",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Yes, this is my specialty" }),
    );
    await waitFor(() =>
      expect(choose).toHaveBeenCalledExactlyOnceWith("QUANTUM"),
    );
  });
  it("keeps locked students in preview and reports a failed save truthfully", async () => {
    const choose = vi.fn().mockRejectedValue(new Error("offline"));
    const { rerender } = render(
      <MemoryRouter>
        <SpecialtyExperience
          data={{ ...ready, unlocked: false, completed: 2 }}
          onChoose={choose}
        />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("button", { name: "Choose Biotech" }),
    ).toBeDisabled();
    rerender(
      <MemoryRouter>
        <SpecialtyExperience data={ready} onChoose={choose} />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Choose Biotech" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Yes, this is my specialty" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "could not save",
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
  it("shows AI mission two only after saved SparBots completion", () => {
    const hub = (sparbotsCompleted: boolean) => (
      <MemoryRouter>
        <SpecialtyExperience
          data={{ ...ready, specialty: "AI", sparbotsCompleted }}
          onChoose={vi.fn()}
        />
      </MemoryRouter>
    );
    const { rerender } = render(hub(false));
    expect(screen.getByText(/finish sparbots/i)).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /play lantern grove/i }),
    ).toBeNull();
    rerender(hub(true));
    expect(
      screen.getByRole("link", { name: /play lantern grove/i }),
    ).toHaveAttribute(
      "href",
      "/student/modules/advanced-ai-lantern-grove/lessons/lantern-grove-trail/activities/lantern-grove",
    );
  });
  it("shows Quantum mission two only after saved Qubit Cove completion", () => {
    const hub = (
      qubitCoveCompleted: boolean,
      specialty: "QUANTUM" | "AI" = "QUANTUM",
    ) => (
      <MemoryRouter>
        <SpecialtyExperience
          data={{ ...ready, specialty, qubitCoveCompleted }}
          onChoose={vi.fn()}
        />
      </MemoryRouter>
    );
    const { rerender } = render(hub(false));
    expect(screen.getByText(/finish qubit cove/i)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /play lupa/i })).toBeNull();
    // The first Quantum game keeps its place.
    expect(
      screen.getByRole("link", { name: /play qubit cove/i }),
    ).toBeInTheDocument();
    rerender(hub(true));
    expect(screen.getByRole("link", { name: /play lupa/i })).toHaveAttribute(
      "href",
      "/student/modules/advanced-quantum-lupas-lagoon/lessons/lupas-lagoon-stone-path/activities/lupas-lagoon",
    );
    rerender(hub(true, "AI"));
    expect(screen.queryByText(/lupa/i)).toBeNull();
  });
  it("opens the second Biotech mission only after BioTrail is saved", () => {
    const hub = (
      biotrailCompleted: boolean,
      specialty: "BIOTECH" | "AI" = "BIOTECH",
    ) => (
      <MemoryRouter>
        <SpecialtyExperience
          data={{ ...ready, specialty, biotrailCompleted }}
          onChoose={vi.fn()}
        />
      </MemoryRouter>
    );
    const { rerender } = render(hub(false));
    expect(screen.getByText(/finish biotrail/i)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /play reedlight/i })).toBeNull();
    rerender(hub(true));
    expect(
      screen.getByRole("link", { name: /play reedlight/i }),
    ).toHaveAttribute(
      "href",
      "/student/modules/advanced-biotech-reedlight/lessons/reedlight-siltglass-dock/activities/reedlight-expedition",
    );
    rerender(hub(true, "AI"));
    expect(screen.queryByText(/reedlight/i)).toBeNull();
  });
  it.each([
    [
      "AI",
      "SparBots: Training Tower",
      "/student/modules/advanced-ai-sparbots/lessons/sparbots-training-tower/activities/sparbots",
    ],
    [
      "QUANTUM",
      "Qubit Cove",
      "/student/modules/advanced-quantum-qubit-cove/lessons/qubit-cove-expedition/activities/qubit_cove",
    ],
    [
      "BIOTECH",
      "BioTrail: Adaptation Islands",
      "/student/modules/advanced-biotech-biotrail/lessons/biotrail-field-lab/activities/biotrail",
    ],
  ] as const)(
    "launches the first %s specialty game",
    (specialty, title, path) => {
      render(
        <MemoryRouter>
          <SpecialtyExperience
            data={{ ...ready, specialty }}
            onChoose={vi.fn()}
          />
        </MemoryRouter>,
      );
      expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
      expect(
        screen.getByRole("link", {
          name: en.specialty.play.replace("{{title}}", title),
        }),
      ).toHaveAttribute("href", path);
    },
  );
});
