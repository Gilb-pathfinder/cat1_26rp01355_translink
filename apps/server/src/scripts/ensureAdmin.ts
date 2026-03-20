import bcrypt from "bcryptjs";
import { prisma } from "../prisma.js";
import { generateUniqueReferralCode } from "../utils/referral.js";

const seedEnabled = process.env.SEED_ADMIN_ON_DEPLOY === "true";
const adminPhone = process.env.SEED_ADMIN_PHONE?.trim();
const adminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();
const adminFullName = process.env.SEED_ADMIN_FULL_NAME?.trim() || "System Admin";
const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim() || null;

const SYSTEM_AGENCY_NAME = "System Admin Agency";
const SYSTEM_AGENCY_LICENSE = "SYS-ADMIN-LICENSE";
const SYSTEM_AGENCY_CODE = "SYS-ADMIN";

async function main() {
  if (!seedEnabled) {
    console.log("Admin seed skipped: SEED_ADMIN_ON_DEPLOY is not true.");
    return;
  }

  if (!adminPhone || !adminPassword) {
    throw new Error("Missing SEED_ADMIN_PHONE or SEED_ADMIN_PASSWORD.");
  }

  const passwordHash = await bcrypt.hash(adminPassword, 10);

  const agency = await prisma.agency.upsert({
    where: { name: SYSTEM_AGENCY_NAME },
    update: {},
    create: {
      name: SYSTEM_AGENCY_NAME,
      agencyName: SYSTEM_AGENCY_NAME,
      agencyCode: SYSTEM_AGENCY_CODE,
      licenseNumber: SYSTEM_AGENCY_LICENSE,
      status: "APPROVED"
    }
  });

  const existingUser = await prisma.user.findUnique({ where: { phone: adminPhone } });

  if (existingUser) {
    await prisma.user.update({
      where: { id: existingUser.id },
      data: {
        fullName: adminFullName,
        email: adminEmail,
        passwordHash,
        role: "ADMIN",
        agencyId: agency.id,
        isActive: true,
        updatedBy: null
      }
    });
    console.log(`Admin user updated: ${adminPhone}`);
    return;
  }

  const referralCode = await generateUniqueReferralCode(prisma);

  await prisma.user.create({
    data: {
      fullName: adminFullName,
      phone: adminPhone,
      email: adminEmail,
      passwordHash,
      role: "ADMIN",
      agencyId: agency.id,
      isActive: true,
      referralCode
    }
  });

  console.log(`Admin user created: ${adminPhone}`);
}

main()
  .catch((error) => {
    console.error("Admin seed failed.");
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
