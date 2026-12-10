import { randomBytes } from "node:crypto";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { bindTestDatabase, runTag } from "../../__tests__/helpers/testDb";

const dbUrl = bindTestDatabase();
describe.skipIf(!dbUrl)("public donation progress on PostgreSQL", () => {
  const campaignId = runTag();
  const token = randomBytes(32).toString("hex");
  const start = new Date(Date.now() - 86_400_000);
  const gift = {
    campaignId,
    paymentId: "receipt-1",
    paidAt: new Date().toISOString(),
    live: true,
    status: "paid",
    currency: "USD",
    paidCents: 2550,
    refundedCents: 0,
  };
  let db: typeof import("../../utils/prisma").default;
  let app: typeof import("../../server").default;
  const send = (body: object) =>
    request(app)
      .post("/api/donations/receipts")
      .set("Authorization", `Bearer ${token}`)
      .send(body);
  const read = () => request(app).get("/api/donations/progress");

  beforeAll(async () => {
    vi.stubEnv("DONATION_CAMPAIGN_ID", campaignId);
    vi.stubEnv("DONATION_SYNC_TOKEN", token);
    vi.stubEnv("DONATION_SYNC_START", start.toISOString());
    vi.stubEnv("DONATION_CHECKOUT_URL", "https://example.org/give");
    db = (await import("../../utils/prisma")).default;
    app = (await import("../../server")).default;
  });
  afterAll(async () => {
    await db?.donationReceipt.deleteMany({ where: { campaignId } });
    vi.unstubAllEnvs();
  });

  it("adds a paid gift once under concurrent delivery and keeps cumulative refunds across older events", async () => {
    expect((await read().expect(200)).body).toEqual({
      checkoutUrl: "https://example.org/give",
      additionalCents: 0,
    });
    await Promise.all([send(gift).expect(204), send(gift).expect(204)]);
    expect((await read()).body.additionalCents).toBe(2550);
    await send({ ...gift, refundedCents: 550 }).expect(204);
    await send(gift).expect(204);
    expect((await read()).body.additionalCents).toBe(2000);
    await send({ ...gift, paidCents: 3000 }).expect(409);
    await send({ ...gift, refundedCents: 2550 }).expect(204);
    expect((await read()).body.additionalCents).toBe(0);
  });
  it("rejects unauthenticated, unrelated, pending, test-mode and invalid payments and excludes opening gifts", async () => {
    const another = { ...gift, paymentId: "rejected" };
    await request(app)
      .post("/api/donations/receipts")
      .send(another)
      .expect(401);
    await send({ ...another, campaignId: "different" }).expect(403);
    for (const patch of [
      { live: false },
      { status: "pending" },
      { currency: "EUR" },
      { paidCents: 0.5 },
      { refundedCents: 2551 },
    ]) {
      await send({ ...another, ...patch }).expect(400);
    }
    await send({
      ...another,
      paidAt: new Date(start.getTime() - 1).toISOString(),
    }).expect(204);
    expect(
      await db.donationReceipt.count({
        where: { campaignId, paymentId: another.paymentId },
      }),
    ).toBe(0);
  });
  it("does not activate writes with missing setup or expose credential-bearing checkout URLs", async () => {
    const checkout = process.env.DONATION_CHECKOUT_URL;
    vi.stubEnv("DONATION_CHECKOUT_URL", "https://user:password@example.org/");
    vi.stubEnv("DONATION_SYNC_START", "");
    try {
      expect((await read()).body).toEqual({
        checkoutUrl: null,
        additionalCents: null,
      });
      await send(gift).expect(503);
    } finally {
      vi.stubEnv("DONATION_CHECKOUT_URL", checkout);
      vi.stubEnv("DONATION_SYNC_START", start.toISOString());
    }
  });
});
