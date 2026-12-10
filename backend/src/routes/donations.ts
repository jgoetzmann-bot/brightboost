import { createHash, timingSafeEqual } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import prisma from "../utils/prisma";

const router = Router();
const id = z.string().trim().min(1).max(128);
const cents = z.number().int().nonnegative().max(2_147_483_647);
const timestamp = z.string().max(40).datetime({ offset: true });
const receipt = z
  .object({
    campaignId: id,
    paymentId: id,
    currency: z.literal("USD"),
    live: z.literal(true),
    status: z.literal("paid"),
    paidAt: timestamp,
    paidCents: cents.positive(),
    refundedCents: cents,
  })
  .strict()
  .refine((gift) => gift.refundedCents <= gift.paidCents);

function acceptsSyncToken(authorization: string | undefined): boolean {
  const secret = process.env.DONATION_SYNC_TOKEN;
  if (!secret || secret.length < 32 || !authorization) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(authorization), digest(`Bearer ${secret}`));
}

function campaignWindow() {
  const campaignId = process.env.DONATION_CAMPAIGN_ID?.trim();
  const start = timestamp.safeParse(process.env.DONATION_SYNC_START);
  if (!campaignId || !start.success) return null;
  return { campaignId, start: new Date(start.data) };
}

// Public, aggregate-only. The checkout remains available if totals are offline.
router.get("/progress", async (_req, res) => {
  const url = URL.canParse(process.env.DONATION_CHECKOUT_URL ?? "")
    ? new URL(process.env.DONATION_CHECKOUT_URL!)
    : null;
  const checkoutUrl =
    url?.protocol === "https:" && !url.username && !url.password
      ? url.href
      : null;
  const campaign = campaignWindow();
  let additionalCents: number | null = null;
  if (campaign) {
    try {
      const { _sum } = await prisma.donationReceipt.aggregate({
        where: {
          campaignId: campaign.campaignId,
          paidAt: { gte: campaign.start },
        },
        _sum: { paidCents: true, refundedCents: true },
      });
      additionalCents = (_sum.paidCents ?? 0) - (_sum.refundedCents ?? 0);
    } catch {
      console.error("Unable to read donation campaign progress");
    }
  }
  res.json({ checkoutUrl, additionalCents });
});

// Receives normalized snapshots from the nonprofit's authenticated payment workflow.
router.post("/receipts", async (req, res) => {
  if (!acceptsSyncToken(req.get("authorization"))) {
    return res.sendStatus(401);
  }
  const campaign = campaignWindow();
  if (!campaign) return res.sendStatus(503);
  const parsed = receipt.safeParse(req.body);
  if (!parsed.success) return res.sendStatus(400);
  const gift = parsed.data;
  if (gift.campaignId !== campaign.campaignId) return res.sendStatus(403);
  const paidAt = new Date(gift.paidAt);
  if (paidAt < campaign.start) return res.sendStatus(204);
  if (paidAt.getTime() > Date.now() + 5 * 60_000) return res.sendStatus(400);

  // A provider payment has one original amount. Retries or an older notification
  // cannot create a second gift or undo a refund that has already arrived.
  const matched = await prisma.$executeRaw`
    INSERT INTO "DonationReceipt" ("campaignId", "paymentId", "paidAt", "paidCents", "refundedCents")
    VALUES (${gift.campaignId}, ${gift.paymentId}, ${paidAt}, ${gift.paidCents}, ${gift.refundedCents})
    ON CONFLICT ("campaignId", "paymentId") DO UPDATE
      SET "refundedCents" = GREATEST("DonationReceipt"."refundedCents", EXCLUDED."refundedCents")
      WHERE "DonationReceipt"."paidCents" = EXCLUDED."paidCents"
        AND "DonationReceipt"."paidAt" = EXCLUDED."paidAt"
  `;
  return res.sendStatus(matched ? 204 : 409);
});

export default router;
