/*
  Warnings:

  - Added the required column `agencyId` to the `User` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Agency" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "galleryImages" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "slogan" TEXT,
ADD COLUMN     "updatedBy" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "agencyId" TEXT,
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "deletedBy" TEXT,
ADD COLUMN     "updatedBy" TEXT;

DO $$
DECLARE default_agency_id TEXT;
BEGIN
  SELECT id INTO default_agency_id
  FROM "Agency"
  ORDER BY "createdAt" ASC
  LIMIT 1;

  IF default_agency_id IS NULL THEN
    INSERT INTO "Agency" (
      "id",
      "name",
      "agencyName",
      "agencyCode",
      "tin",
      "licenseNumber",
      "registrationNumber",
      "status",
      "createdAt",
      "updatedAt"
    )
    VALUES (
      'migration-default-agency',
      'Migration Default Agency',
      'Migration Default Agency',
      'MIGRATION-DEFAULT-AGENCY',
      'MIGRATION-TIN-DEFAULT',
      'MIGRATION-LICENSE-DEFAULT',
      'MIGRATION-REG-DEFAULT',
      'APPROVED',
      NOW(),
      NOW()
    )
    ON CONFLICT ("id") DO NOTHING;

    SELECT id INTO default_agency_id
    FROM "Agency"
    WHERE id = 'migration-default-agency'
    LIMIT 1;
  END IF;

  -- Prefer matching agency owner account to its agency.
  UPDATE "User" u
  SET "agencyId" = a.id
  FROM "Agency" a
  WHERE u."agencyId" IS NULL
    AND a."ownerId" = u.id;

  -- Backfill all remaining users to default agency.
  UPDATE "User"
  SET "agencyId" = default_agency_id
  WHERE "agencyId" IS NULL;
END $$;

ALTER TABLE "User" ALTER COLUMN "agencyId" SET NOT NULL;

-- CreateTable
CREATE TABLE "Driver" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "licenseNumber" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "agencyId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Driver_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Driver_phone_key" ON "Driver"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "Driver_licenseNumber_key" ON "Driver"("licenseNumber");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Driver" ADD CONSTRAINT "Driver_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
