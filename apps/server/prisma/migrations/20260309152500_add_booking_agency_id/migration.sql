ALTER TABLE "Booking"
ADD COLUMN "agencyId" TEXT;

UPDATE "Booking" b
SET "agencyId" = t."agencyId"
FROM "Trip" t
WHERE b."tripId" = t."id";

ALTER TABLE "Booking"
ALTER COLUMN "agencyId" SET NOT NULL;

ALTER TABLE "Booking"
ADD CONSTRAINT "Booking_agencyId_fkey"
FOREIGN KEY ("agencyId") REFERENCES "Agency"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "Booking_agencyId_idx" ON "Booking"("agencyId");
