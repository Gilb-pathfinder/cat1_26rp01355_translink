ALTER TABLE "BoardingLog" ADD COLUMN "stationName" TEXT;

UPDATE "BoardingLog" bl
SET "stationName" = COALESCE(s."name", ss."stationName")
FROM "StationStaff" ss
LEFT JOIN "Station" s ON s."id" = ss."stationId"
WHERE ss."id" = bl."staffId"
  AND bl."stationName" IS NULL;
