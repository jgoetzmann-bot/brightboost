import {
  render,
  cleanup,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { WorkshopSave } from "../workshop/WorkshopSave";
import { AuthContext } from "@/contexts/AuthContext";
import type { Card, Pair } from "@shared/progression/workshop";
import type { ContextType } from "react";
const api = vi.hoisted(() => ({ post: vi.fn(), patch: vi.fn(), get: vi.fn() }));
vi.mock("@/services/api", () => ({ useApi: () => api }));
vi.mock("react-i18next", async () => {
  const { enMock } = await import("@/test/i18nMock");
  return enMock();
});
const card: Card = {
  v: 1,
  band: "k2",
  event: "dash",
  power: 80,
  setting: 0,
  thought: "shorter",
};
const pair: Pair = {
  v: 1,
  band: "k2",
  drive: 16,
  goal: 2,
  fault: 12,
  fix: null,
};
const restore = vi.fn();
function page(content: Card | Pair, owner = "first") {
  const auth = {
    user: { id: owner, role: "student" },
    token: "session",
  } as ContextType<typeof AuthContext>;
  return (
    <AuthContext.Provider value={auth}>
      <WorkshopSave value={content} restore={restore} />
    </AuthContext.Provider>
  );
}
beforeEach(() => {
  vi.resetAllMocks();
  api.get.mockImplementation(async (path: string) =>
    path === "/student/courses"
      ? [
          { courseId: "wrong", gradeBand: "g3_5" },
          { courseId: "right", gradeBand: "k2" },
        ]
      : [],
  );
});
afterEach(() => {
  cleanup();
  localStorage.clear();
});
it.each([card, pair])(
  "retries a failed private save with the same controlled choices",
  async (content) => {
    api.post
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue({ id: "draft" });
    api.patch.mockResolvedValue({});
    const { rerender } = render(page(content));
    fireEvent.click(screen.getByText("Save privately"));
    fireEvent.click(await screen.findByText("Try saving again"));
    await screen.findByText("Saved privately.");
    expect(api.post).toHaveBeenLastCalledWith("/creations", {
      courseId: "right",
      type: "event" in content ? "coach_card" : "gear_pair",
      content,
    });
    const next =
      "event" in content
        ? { ...content, thought: "same" as const }
        : { ...content, fix: 8 as const };
    rerender(page(next));
    expect(screen.queryByText("Saved privately.")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Open my saved work"));
    expect(restore).toHaveBeenCalledWith(content);
    fireEvent.click(screen.getByText("Save privately"));
    await waitFor(() =>
      expect(api.patch).toHaveBeenCalledWith("/creations/draft", {
        content: next,
      }),
    );
    await screen.findByText("Saved privately.");
    rerender(page(content, "another"));
    expect(screen.queryByText("Open my saved work")).toBeNull();
  },
);
it("does not offer a machine with no possible repair", () => {
  localStorage.setItem(
    "bb.work.gear_pair.k2.first",
    JSON.stringify({ ...pair, drive: 8 }),
  );
  render(page(pair));
  expect(screen.queryByText("Open my saved work")).toBeNull();
});
it("restores only the student's own validated draft on a second device", async () => {
  api.get.mockImplementation(async (path: string) => {
    if (path === "/student/courses")
      return [{ courseId: "right", gradeBand: "k2" }];
    if (path.startsWith("/creations?"))
      return ["other", "first"].map((id) => ({
        id,
        authorId: id,
        type: "coach_card",
        status: "IN_PROGRESS",
      }));
    if (path === "/creations/first") return { content: card };
    throw Error("unknown");
  });
  render(page({ ...card, power: 10 }));
  fireEvent.click(await screen.findByText("Open my saved work"));
  expect(restore).toHaveBeenCalledWith(card);
  expect(api.get).not.toHaveBeenCalledWith("/creations/other");
});
