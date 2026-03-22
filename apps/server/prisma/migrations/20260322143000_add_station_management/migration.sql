CREATE TABLE "Station" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "city" TEXT,
  "agencyId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Station_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "StationStaff" ADD COLUMN "stationId" TEXT;
ALTER TABLE "Trip" ADD COLUMN "stationId" TEXT;

CREATE UNIQUE INDEX "Station_agencyId_name_key" ON "Station"("agencyId", "name");
CREATE INDEX "Trip_stationId_idx" ON "Trip"("stationId");
CREATE INDEX "StationStaff_stationId_idx" ON "StationStaff"("stationId");

ALTER TABLE "Station"
  ADD CONSTRAINT "Station_agencyId_fkey"
  FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "StationStaff"
  ADD CONSTRAINT "StationStaff_stationId_fkey"
  FOREIGN KEY ("stationId") REFERENCES "Station"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Trip"
  ADD CONSTRAINT "Trip_stationId_fkey"
  FOREIGN KEY ("stationId") REFERENCES "Station"("id") ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "Station" ("id", "name", "city", "agencyId", "createdAt", "updatedAt")
SELECT
  md5(concat('route-origin-', r."agencyId", '-', r."origin")),
  r."origin",
  r."origin",
  r."agencyId",
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
FROM "Route" r
WHERE trim(coalesce(r."origin", '')) <> ''
ON CONFLICT ("agencyId", "name") DO NOTHING;

INSERT INTO "Station" ("id", "name", "city", "agencyId", "createdAt", "updatedAt")
SELECT
  md5(concat('staff-station-', u."agencyId", '-', ss."stationName")),
  ss."stationName",
  ss."stationName",
  u."agencyId",
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
FROM "StationStaff" ss
JOIN "User" u ON u."id" = ss."userId"
WHERE u."agencyId" IS NOT NULL
  AND trim(coalesce(ss."stationName", '')) <> ''
ON CONFLICT ("agencyId", "name") DO NOTHING;

UPDATE "StationStaff" ss
SET "stationId" = s."id"
FROM "User" u, "Station" s
WHERE u."id" = ss."userId"
  AND s."agencyId" = u."agencyId"
  AND s."name" = ss."stationName"
  AND ss."stationId" IS NULL;

UPDATE "Trip" t
SET "stationId" = s."id"
FROM "Route" r, "Station" s
WHERE r."id" = t."routeId"
  AND s."agencyId" = t."agencyId"
  AND s."name" = r."origin"
  AND t."stationId" IS NULL;

