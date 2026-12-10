import { useEffect, useState } from "react";
import { API_BASE, join } from "@/services/api";

export const OPENING_CENTS = 202_300;
export const GOAL_CENTS = 300_000;

export function resolveDonationUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  try {
    const url = new URL(raw.trim());
    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export function useDonationCampaign() {
  const fallbackUrl = resolveDonationUrl(import.meta.env.VITE_DONATION_URL);
  const [checkoutUrl, setCheckoutUrl] = useState(fallbackUrl);
  const [additionalCents, setAdditionalCents] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let loading = false;

    async function refresh() {
      if (loading || document.visibilityState === "hidden") return;
      loading = true;
      try {
        const response = await fetch(join(API_BASE, "/donations/progress"), {
          credentials: "omit",
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) return;
        const data = await response.json();
        if (!data || controller.signal.aborted) return;
        if ("checkoutUrl" in data)
          setCheckoutUrl(resolveDonationUrl(data.checkoutUrl) ?? fallbackUrl);
        if (
          Number.isSafeInteger(data.additionalCents) &&
          data.additionalCents >= 0 &&
          data.additionalCents <= Number.MAX_SAFE_INTEGER - OPENING_CENTS
        ) {
          setAdditionalCents(data.additionalCents);
        }
      } catch {
        // Keep the most recently confirmed total and checkout during an outage.
      } finally {
        loading = false;
      }
    }

    void refresh();
    const timer = window.setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [fallbackUrl]);

  return {
    checkoutUrl,
    raisedCents: OPENING_CENTS + (additionalCents ?? 0),
    openingOnly: additionalCents === null,
  };
}
