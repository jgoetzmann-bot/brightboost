import { act, render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import DocumentHead from "@/public/DocumentHead";
import Donate from "../Donate";
import { resolveDonationUrl } from "@/hooks/useDonationCampaign";
import { track } from "@/lib/analytics";

vi.mock("react-i18next", async () => {
  const { enMock } = await import("@/test/i18nMock");
  return enMock();
});
vi.mock("@/lib/analytics", () => ({ track: vi.fn() }));

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/donate"]}>
      <DocumentHead />
      <Donate />
    </MemoryRouter>,
  );
}
const getGivingLink = () =>
  screen.getByRole("link", { name: "Donate to Bright Bots Initiative" });
const fetchCampaign = vi.fn<typeof fetch>();
const snapshot = (additionalCents: unknown, checkoutUrl: unknown = null) =>
  Response.json({ additionalCents, checkoutUrl });

describe("checkout URLs", () => {
  it("keeps a valid HTTPS payment link and its campaign parameters", () => {
    expect(resolveDonationUrl(" https://example.org/give?campaign=test ")).toBe(
      "https://example.org/give?campaign=test",
    );
  });
  it.each([
    undefined,
    "",
    "/give",
    "http://example.org/give",
    "javascript:alert(1)",
    "data:text/html,hi",
    "https://user:password@example.org/",
    42,
  ])("rejects %s", (raw) => {
    expect(resolveDonationUrl(raw)).toBeNull();
  });
});

describe("public donation campaign", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchCampaign.mockReset().mockResolvedValue(snapshot(null));
    vi.stubGlobal("fetch", fetchCampaign);
    vi.stubEnv("VITE_DONATION_URL", "");
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("shows the confirmed opening amount and a contact when checkout is unavailable", async () => {
    renderPage();
    expect(screen.getByText("67.4% funded")).toBeInTheDocument();
    expect(screen.getByText("$977 to go")).toBeInTheDocument();
    expect(screen.getByText("Confirmed opening balance")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuetext",
      "$2,023 raised toward a $3,000 goal",
    );
    expect(
      screen.getByRole("link", { name: "Ask about donating" }),
    ).toHaveAttribute("href", "mailto:info@brightbotsint.org");
    expect(
      screen.queryByRole("link", { name: "Donate to Bright Bots Initiative" }),
    ).toBeNull();
    expect(screen.getByText(/501\(c\)\(3\) nonprofit/)).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Support Bright Boost" }),
    ).toBeNull();
    await act(async () => {});
  });

  it("opens the published checkout and a click leaves the amount alone", async () => {
    fetchCampaign.mockResolvedValueOnce(
      snapshot(2_550, "https://example.org/give"),
    );
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("$2,048.50");
    const donate = getGivingLink();
    expect(donate).toHaveAttribute("href", "https://example.org/give");
    expect(donate).toHaveAttribute("target", "_blank");
    expect(donate).toHaveAttribute("rel", "noreferrer");
    await user.click(donate);
    expect(track).toHaveBeenCalledWith({ kind: "donation_clicked" });
    expect(screen.getByText("$951.50 to go")).toBeInTheDocument();
    expect(fetchCampaign).toHaveBeenCalledTimes(1);
    expect(fetchCampaign).toHaveBeenCalledWith(
      "/api/donations/progress",
      expect.objectContaining({ credentials: "omit" }),
    );
  });

  it("refreshes a returned tab, handles refunds, and caps the bar at its goal", async () => {
    fetchCampaign
      .mockResolvedValueOnce(snapshot(100_000))
      .mockResolvedValueOnce(snapshot(95_000));
    renderPage();
    await screen.findByText("$3,023");
    expect(screen.getByText("Goal reached")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("value", "300000");
    act(() => {
      window.dispatchEvent(new Event("focus"));
    });
    await screen.findByText("$2,973");
    expect(screen.getByText("$27 to go")).toBeInTheDocument();
  });

  it("retains a confirmed total and checkout during a failed refresh", async () => {
    fetchCampaign
      .mockResolvedValueOnce(snapshot(5_000, "https://example.org/campaign"))
      .mockRejectedValueOnce(new Error("offline"));
    renderPage();
    await screen.findByText("$2,073");
    await act(async () => {
      window.dispatchEvent(new Event("focus"));
    });
    expect(fetchCampaign).toHaveBeenCalledTimes(2);
    expect(screen.getByText("$2,073")).toBeInTheDocument();
    expect(getGivingLink()).toHaveAttribute(
      "href",
      "https://example.org/campaign",
    );
  });

  it("uses the build-time link during an outage and ignores malformed totals", async () => {
    vi.stubEnv("VITE_DONATION_URL", "https://example.org/give");
    fetchCampaign.mockResolvedValueOnce(snapshot(-51, "javascript:alert(1)"));
    renderPage();
    await waitFor(() => expect(fetchCampaign).toHaveBeenCalledOnce());
    expect(getGivingLink()).toHaveAttribute("href", "https://example.org/give");
    expect(screen.getByText("$977 to go")).toBeInTheDocument();
  });

  it("retains the optional giving notice, feedback link and page title", async () => {
    const previousTitle = document.title;
    const { unmount } = renderPage();
    expect(document.title).toBe("Support Bright Boost — Bright Boost");
    expect(
      screen.getByText(
        "Donating is optional and never required to use Bright Boost.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Give feedback" })).toHaveAttribute(
      "href",
      "/feedback",
    );
    await act(async () => {});
    unmount();
    expect(document.title).toBe(previousTitle);
  });
});
