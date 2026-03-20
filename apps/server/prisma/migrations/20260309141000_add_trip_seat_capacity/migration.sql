ALTER TABLE "Trip"
ADD COLUMN "seatCapacity" INTEGER NOT NULL DEFAULT 0;

UPDATE "Trip" t
SET "seatCapacity" = b."capacity"
FROM "Bus" b
WHERE t."busId" = b."id";
