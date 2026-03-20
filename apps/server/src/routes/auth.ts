import { Router } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "../prisma.js";
import { createAccessToken } from "../utils/security.js";
import { generateUniqueReferralCode } from "../utils/referral.js";

const router = Router();

const registerSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(9),
  email: z.string().email().optional(),
  password: z.string().min(6),
  role: z.enum(["PASSENGER", "AGENCY", "STAFF", "ADMIN"]).default("PASSENGER"),
  agencyId: z.string().optional()
});

router.post("/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const { fullName, phone, email, password, role, agencyId } = parsed.data;
  if (role === "AGENCY" || role === "ADMIN" || role === "STAFF") {
    return res.status(403).json({ message: "Only passenger self-registration is allowed. Other roles are created by admin/agency." });
  }

  const agency = agencyId
    ? await prisma.agency.findUnique({ where: { id: agencyId } })
    : await prisma.agency.findFirst({ where: { status: "APPROVED" }, orderBy: { createdAt: "asc" } });
  if (!agency) {
    return res.status(400).json({ message: "No agency available for registration." });
  }

  const existing = await prisma.user.findFirst({
    where: { OR: [{ phone }, email ? { email } : undefined].filter(Boolean) as any }
  });

  if (existing) {
    return res.status(409).json({ message: "User already exists" });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      fullName,
      phone,
      email,
      passwordHash,
      role,
      agencyId: agency.id,
      referralCode: await generateUniqueReferralCode(prisma)
    }
  });

  const token = createAccessToken({ sub: user.id, role: user.role as any });
  return res.status(201).json({ token, user });
});

router.post("/login", async (req, res) => {
  const schema = z.object({
    phone: z.string().min(9),
    password: z.string().min(6)
  });

  const parsed = schema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const { phone, password } = parsed.data;
  const user = await prisma.user.findUnique({ where: { phone } });

  if (!user) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const validPassword = await bcrypt.compare(password, user.passwordHash);
  if (!validPassword) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const token = createAccessToken({ sub: user.id, role: user.role as any });
  return res.json({ token, user });
});

export default router;
