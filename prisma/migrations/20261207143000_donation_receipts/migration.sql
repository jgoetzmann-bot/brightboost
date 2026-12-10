CREATE TABLE "DonationReceipt" (
    "campaignId" VARCHAR(128) NOT NULL,
    "paymentId" VARCHAR(128) NOT NULL,
    "paidCents" INTEGER NOT NULL CHECK ("paidCents" > 0),
    "refundedCents" INTEGER NOT NULL DEFAULT 0 CHECK ("refundedCents" BETWEEN 0 AND "paidCents"),
    "paidAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "DonationReceipt_pkey" PRIMARY KEY ("campaignId", "paymentId")
);
