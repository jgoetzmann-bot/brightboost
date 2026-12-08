import { Suspense } from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import {
  BiomeBuddyActivity,
  WaterworksActivity,
  studentLabStorage,
} from "../MasteryLabActivity";
const auth = vi.hoisted(() => ({ user: { id: "first" } }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => auth }));
vi.mock("react-i18next", async () =>
  (await import("@/test/i18nMock")).enMock(),
);
vi.mock("../../waterworks/WaterworksGame", () => ({
  default: ({
    onMilestone,
    classBand,
  }: {
    onMilestone: () => void;
    classBand: string;
  }) => <button onClick={onMilestone}>water {classBand}</button>,
}));
vi.mock("../../biomeBuddy/BiomeBuddyGame", () => ({
  default: ({
    onMilestone,
    classBand,
  }: {
    onMilestone: () => void;
    classBand: string;
  }) => <button onClick={onMilestone}>buddy {classBand}</button>,
}));
beforeEach(() => {
  localStorage.clear();
  auth.user = { id: "first" };
});
it.each([
  [WaterworksActivity, "waterworks", "water"],
  [BiomeBuddyActivity, "biome_buddy", "buddy"],
] as const)(
  "records an earned experiment through ActivityPlayer and allows a failed save to be retried",
  async (Activity, key, name) => {
    const finish = vi
      .fn()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);
    render(
      <Suspense>
        <Activity config={{ gradeBand: "g3_5" }} onComplete={finish} />
      </Suspense>,
    );
    const play = await screen.findByRole("button", { name: name + " g35" });
    expect(
      screen.queryByRole("button", { name: "Finish activity" }),
    ).toBeNull();
    fireEvent.click(play);
    const save = screen.getByRole("button", { name: "Finish activity" });
    fireEvent.click(save);
    expect(await screen.findByRole("alert")).toBeVisible();
    fireEvent.click(save);
    await waitFor(() => expect(save).toBeDisabled());
    expect(finish).toHaveBeenCalledTimes(2);
    expect(finish).toHaveBeenLastCalledWith({
      gameKey: key,
      score: 1,
      total: 1,
      roundsCompleted: 1,
      streakMax: 0,
    });
  },
);
it("starts clean for the next learner on a shared device and never reads public workshop drafts", async () => {
  const key = "waterworks:draft:v1";
  localStorage.setItem(key, "public");
  const a = studentLabStorage("first", "k2")!,
    b = studentLabStorage("second", "k2")!;
  expect(a.getItem(key)).toBeNull();
  a.setItem(key, "first draft");
  expect(b.getItem(key)).toBeNull();
  expect(studentLabStorage("first", "g35")!.getItem(key)).toBeNull();
  expect(localStorage.getItem(key)).toBe("public");
  const view = render(
    <Suspense>
      <WaterworksActivity onComplete={vi.fn()} />
    </Suspense>,
  );
  fireEvent.click(await screen.findByRole("button", { name: "water k2" }));
  expect(screen.getByRole("button", { name: "Finish activity" })).toBeVisible();
  auth.user = { id: "second" };
  view.rerender(
    <Suspense>
      <WaterworksActivity onComplete={vi.fn()} />
    </Suspense>,
  );
  expect(screen.queryByRole("button", { name: "Finish activity" })).toBeNull();
});
