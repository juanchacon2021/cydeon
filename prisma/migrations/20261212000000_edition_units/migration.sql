CREATE TABLE "EditionUnit" (
    "number" INTEGER NOT NULL,
    "orderId" TEXT,
    CONSTRAINT "EditionUnit_pkey" PRIMARY KEY ("number")
);

CREATE INDEX "EditionUnit_orderId_idx" ON "EditionUnit"("orderId");

ALTER TABLE "EditionUnit" ADD CONSTRAINT "EditionUnit_orderId_fkey"
    FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "EditionUnit" ("number") SELECT generate_series(1, 100);

-- Assign numbers to existing active orders, oldest first.
-- This renumbers them: do not run as is if customers were already told their number.
WITH expanded AS (
    SELECT o."id", row_number() OVER (ORDER BY o."createdAt", o."id") AS n
    FROM "Order" o
    CROSS JOIN LATERAL generate_series(1, o."quantity")
    WHERE o."status" IN ('reserved', 'pending', 'pending_verification', 'paid')
)
UPDATE "EditionUnit" u SET "orderId" = e."id" FROM expanded e WHERE u."number" = e.n;

UPDATE "Order" o SET "number" = m.first
FROM (SELECT "orderId", min("number") AS first FROM "EditionUnit" GROUP BY "orderId") m
WHERE o."id" = m."orderId";
