-- CreateTable
CREATE TABLE "ServiceChargeConfig" (
    "id" TEXT NOT NULL,
    "agencyId" TEXT NOT NULL,
    "rate" DOUBLE PRECISION NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServiceChargeConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GainedFee" (
    "id" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "agencyId" TEXT NOT NULL,
    "serviceChargeConfigId" TEXT,
    "rate" DOUBLE PRECISION NOT NULL,
    "grossAmount" DOUBLE PRECISION NOT NULL,
    "feeAmount" DOUBLE PRECISION NOT NULL,
    "netAmount" DOUBLE PRECISION NOT NULL,
    "paidAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GainedFee_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ServiceChargeConfig_agencyId_key" ON "ServiceChargeConfig"("agencyId");

-- CreateIndex
CREATE UNIQUE INDEX "GainedFee_paymentId_key" ON "GainedFee"("paymentId");

-- CreateIndex
CREATE UNIQUE INDEX "GainedFee_bookingId_key" ON "GainedFee"("bookingId");

-- CreateIndex
CREATE INDEX "GainedFee_agencyId_paidAt_idx" ON "GainedFee"("agencyId", "paidAt");

-- AddForeignKey
ALTER TABLE "ServiceChargeConfig" ADD CONSTRAINT "ServiceChargeConfig_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GainedFee" ADD CONSTRAINT "GainedFee_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GainedFee" ADD CONSTRAINT "GainedFee_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GainedFee" ADD CONSTRAINT "GainedFee_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GainedFee" ADD CONSTRAINT "GainedFee_serviceChargeConfigId_fkey" FOREIGN KEY ("serviceChargeConfigId") REFERENCES "ServiceChargeConfig"("id") ON DELETE SET NULL ON UPDATE CASCADE;
