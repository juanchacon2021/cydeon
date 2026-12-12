ALTER TABLE "Order" ALTER COLUMN "amountUsd" TYPE DOUBLE PRECISION;

ALTER TABLE "Order"
  ADD COLUMN "paymentReference" TEXT,
  ADD COLUMN "bcvUsdRate" DOUBLE PRECISION,
  ADD COLUMN "amountVes" DOUBLE PRECISION,
  ADD COLUMN "shippingMethod" TEXT,
  ADD COLUMN "shippingAgency" TEXT,
  ADD COLUMN "shippingState" TEXT,
  ADD COLUMN "shippingMunicipality" TEXT,
  ADD COLUMN "shippingAddress" TEXT,
  ADD COLUMN "shippingReference" TEXT,
  ADD COLUMN "nationalId" TEXT,
  ADD COLUMN "phone" TEXT;
