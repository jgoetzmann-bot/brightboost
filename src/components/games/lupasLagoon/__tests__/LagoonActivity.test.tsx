import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/locales/en/common.json";

const state = vi.hoisted(() => ({
  user: { id: "learner-1", role: "student" } as {
    id: string;
    role: string;
  } | null,
  specialty: {
    status: "ready" as "ready" | "loading" | "error",
    data: {
      unlocked: true,
      specialty: "QUANTUM" as string | null,
      completed: 5,
      required: 5,
      qubitCoveCompleted: true,
    } as Record<string, unknown> | null,
    refresh: vi.fn(),
  },
  mounted: [] as Array<Record<string, unknown>>,
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => {
      let value: unknown = en;
      for (const k of key.split("."))
        value = (value as Record<string, unknown>)?.[k];
      return String(value ?? key);
    },
  }),
}));
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: state.user }),
}));
vi.mock("@/contexts/SpecialtyContext", () => ({
  useSpecialty: () => state.specialty,
}));
vi.mock("../LupasLagoon", () => ({
  default: (props: Record<string, unknown>) => {
    state.mounted.push(props);
    return <div data-testid="lagoon" />;
  },
}));
import LagoonActivity from "../LagoonActivity";

const show = (props: Parameters<typeof LagoonActivity>[0] = {}) =>
  render(
    <MemoryRouter>
      <LagoonActivity onComplete={vi.fn()} {...props} />
    </MemoryRouter>,
  );
const LOCKED = "Finish Qubit Cove to open Lupa’s Lagoon.";
const NOT_QUANTUM =
  "Qubit Cove opens after Set 3 when you choose Quantum. View my specialty.";
const SET_3 = "Your specialty opens after Set 3.";

describe("Lupa's Lagoon classroom entry", () => {
  beforeEach(() => {
    state.user = { id: "learner-1", role: "student" };
    state.specialty.status = "ready";
    state.specialty.data = {
      unlocked: true,
      specialty: "QUANTUM",
      completed: 5,
      required: 5,
      qubitCoveCompleted: true,
    };
    state.mounted.length = 0;
  });

  it("opens for a Quantum learner with Qubit Cove saved, scoped to that learner and band", async () => {
    show({ config: { gradeBand: "g3_5" } });
    expect(await screen.findByTestId("lagoon")).toBeInTheDocument();
    expect(state.mounted[0]).toMatchObject({
      scope: "student:learner-1",
      band: "g3_5",
    });
    expect(state.mounted[0].preview).toBeUndefined();
  });

  it("defaults to K–2 for a missing or unknown band", async () => {
    show({ config: { gradeBand: "g6_8" } });
    expect(await screen.findByTestId("lagoon")).toBeInTheDocument();
    expect(state.mounted[0]).toMatchObject({ band: "k2" });
  });

  it.each([
    ["an unfinished Cove", { qubitCoveCompleted: false }, LOCKED],
    ["a missing Cove flag", { qubitCoveCompleted: undefined }, LOCKED],
    ["another specialty", { specialty: "AI" }, NOT_QUANTUM],
    ["no specialty yet", { specialty: null }, NOT_QUANTUM],
    ["an unfinished Set 3", { unlocked: false, completed: 4 }, SET_3],
  ])("stays closed with %s and says how to open it", (_name, change, why) => {
    state.specialty.data = { ...state.specialty.data, ...change };
    show();
    const link = screen.getByRole("link", { name: why });
    expect(link).toHaveAttribute("href", "/student/specialty");
    expect(screen.queryByTestId("lagoon")).toBeNull();
    expect(state.mounted).toHaveLength(0);
  });

  it("stays closed for staff, signed-out visitors and uncredited mounts", () => {
    state.user = { id: "t-1", role: "TEACHER" };
    const first = show();
    expect(screen.getByRole("link", { name: LOCKED })).toBeInTheDocument();
    first.unmount();
    state.user = null;
    state.specialty.data = null;
    const second = show();
    expect(screen.getByRole("link", { name: SET_3 })).toBeInTheDocument();
    second.unmount();
    state.specialty.data = {
      unlocked: true,
      specialty: "QUANTUM",
      qubitCoveCompleted: true,
    };
    state.user = { id: "learner-1", role: "student" };
    render(
      <MemoryRouter>
        <LagoonActivity />
      </MemoryRouter>,
    );
    expect(screen.getByRole("link", { name: LOCKED })).toBeInTheDocument();
    expect(state.mounted).toHaveLength(0);
  });

  it("explains loading and a failed status check, with a way to retry", () => {
    state.specialty.status = "loading";
    const loading = show();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Opening your next chapter…",
    );
    loading.unmount();
    state.specialty.status = "error";
    state.specialty.data = null;
    show();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "We could not check your specialty.",
    );
    screen.getByRole("button", { name: "Try again" }).click();
    expect(state.specialty.refresh).toHaveBeenCalledTimes(1);
    expect(state.mounted).toHaveLength(0);
  });
});
