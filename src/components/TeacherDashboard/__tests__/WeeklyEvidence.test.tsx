import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import WeeklyEvidence from "../WeeklyEvidence";
import { api } from "@/services/api";
vi.mock("@/services/api", () => ({ api: { getWeeklyEvidence: vi.fn() } }));
vi.mock("react-i18next", async () =>
  (await import("@/test/i18nMock")).enMock(),
);
const result = {
  windowStart: "2026-11-24",
  windowEnd: "2026-12-01",
  rosterSize: 4,
  studentsWithGameFinish: 1,
  gameCompletions: 3,
  activeStudents: 2,
};
it("shows the selected roster, clears old counts and offers retry on failure", async () => {
  vi.mocked(api.getWeeklyEvidence)
    .mockResolvedValueOnce(result)
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce({
      ...result,
      rosterSize: 0,
      studentsWithGameFinish: 0,
      gameCompletions: 0,
      activeStudents: 0,
    });
  render(
    <WeeklyEvidence
      courses={[
        { id: "first", title: "First" },
        { id: "second", title: "Second" },
      ]}
    />,
  );
  expect(await screen.findByText("1 of 4 (25%)")).toBeVisible();
  fireEvent.change(screen.getByRole("combobox", { name: "Class" }), {
    target: { value: "second" },
  });
  expect(screen.queryByText("1 of 4 (25%)")).toBeNull();
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "could not be loaded",
  );
  fireEvent.click(screen.getByRole("button", { name: /try again/i }));
  expect(
    await screen.findByText("This class has no enrolled learners yet."),
  ).toBeVisible();
  expect(vi.mocked(api.getWeeklyEvidence).mock.calls.map((c) => c[0])).toEqual([
    "first",
    "second",
    "second",
  ]);
});
