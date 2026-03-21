import { Router } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "../prisma.js";
import { generateUniqueReferralCode } from "../utils/referral.js";

const router = Router();

const routeSchema = z.object({
  origin: z.string().min(2),
  destination: z.string().min(2),
  basePrice: z.coerce.number().min(1),
  distanceKm: z.coerce.number().int().min(1)
});

const routeUpdateSchema = z.object({
  origin: z.string().min(2).optional(),
  destination: z.string().min(2).optional(),
  basePrice: z.coerce.number().min(1).optional(),
  distanceKm: z.coerce.number().int().min(1).optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional()
});

const busSchema = z.object({
  plateNumber: z.string().min(5),
  model: z.string().min(2),
  capacity: z.coerce.number().int().min(1),
  driverName: z.string().min(2).optional(),
  driverId: z.string().optional()
});

const busUpdateSchema = z.object({
  plateNumber: z.string().min(5).optional(),
  model: z.string().min(2).optional(),
  capacity: z.coerce.number().int().min(1).optional(),
  driverName: z.string().min(2).optional(),
  driverId: z.string().optional()
});

const driverSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(9),
  licenseNumber: z.string().min(3),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional().default("ACTIVE")
});

const scheduleSchema = z.object({
  routeId: z.string().min(1),
  busId: z.string().min(1),
  departureAt: z.string().datetime(),
  arrivalAt: z.string().datetime(),
  seatCapacity: z.coerce.number().int().min(1).optional(),
  status: z.enum(["SCHEDULED", "DELAYED", "CANCELLED", "COMPLETED"]).optional().default("SCHEDULED")
});

const scheduleUpdateSchema = z.object({
  departureAt: z.string().datetime().optional(),
  arrivalAt: z.string().datetime().optional(),
  price: z.coerce.number().min(1).optional(),
  status: z.enum(["SCHEDULED", "DELAYED", "CANCELLED", "COMPLETED"]).optional()
});

const emptyStringToUndefined = (value: unknown) => {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
};

const optionalTrimmedString = () => z.preprocess(emptyStringToUndefined, z.string().min(2).optional());
const optionalPhoneString = () => z.preprocess(emptyStringToUndefined, z.string().min(9).optional());
const optionalEmailString = () => z.preprocess(emptyStringToUndefined, z.string().email().optional());
const optionalUrlString = () => z.preprocess(emptyStringToUndefined, z.string().url().optional());
const optionalMaxString = (max: number) => z.preprocess(emptyStringToUndefined, z.string().max(max).optional());

const settingsSchema = z.object({
  agencyName: optionalTrimmedString(),
  phone: optionalPhoneString(),
  email: optionalEmailString(),
  website: optionalUrlString(),
  slogan: optionalMaxString(200),
  country: optionalTrimmedString(),
  province: optionalTrimmedString(),
  district: optionalTrimmedString(),
  city: optionalTrimmedString(),
  address: optionalTrimmedString(),
  galleryImages: z
    .array(
      z
        .string()
        .trim()
        .refine(
          (value) => {
            if (!value) return false;
            if (value.startsWith("data:image/")) return true;
            return z.string().url().safeParse(value).success;
          },
          { message: "Each gallery image must be a valid URL or image data URI." }
        )
    )
    .optional()
});

const getCurrentAgency = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { agencyId: true }
  });

  if (user?.agencyId) {
    const agencyByMembership = await prisma.agency.findUnique({
      where: { id: user.agencyId }
    });
    if (agencyByMembership) {
      return agencyByMembership;
    }
  }

  // Backward compatibility for accounts that only map via ownerId.
  return prisma.agency.findUnique({ where: { ownerId: userId } });
};

router.get("/dashboard", async (req, res) => {
  const agency = await getCurrentAgency(req.auth!.userId);
  if (!agency) {
    return res.status(404).json({ message: "Agency not found for current user" });
  }

  const [totalTrips, activeBuses, routes, bookings] = await Promise.all([
    prisma.trip.count({ where: { agencyId: agency.id } }),
    prisma.bus.count({ where: { agencyId: agency.id } }),
    prisma.route.count({ where: { agencyId: agency.id } }),
    prisma.booking.findMany({ where: { trip: { agencyId: agency.id }, status: "PAID" }, include: { trip: true } })
  ]);

  const totalRevenue = bookings.reduce((sum, b) => sum + b.trip.price, 0);

  return res.json({ totalTrips, activeBuses, routes, totalRevenue, occupancyRate: totalTrips ? Math.min(100, (bookings.length / (totalTrips * 30)) * 100) : 0 });
});

router.get("/routes", async (req, res) => {
  const agency = await getCurrentAgency(req.auth!.userId);
  if (!agency) {
    return res.status(404).json({ message: "Agency not found" });
  }
  const routes = await prisma.route.findMany({ where: { agencyId: agency.id }, orderBy: { createdAt: "desc" } });
  return res.json(routes);
});

router.post("/routes", async (req, res) => {
  const parsed = routeSchema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const agency = await getCurrentAgency(req.auth!.userId);
  if (!agency) {
    return res.status(404).json({ message: "Agency not found" });
  }

  const route = await prisma.route.create({
    data: {
      origin: parsed.data.origin,
      destination: parsed.data.destination,
      basePrice: parsed.data.basePrice,
      distanceKm: parsed.data.distanceKm,
      agency: { connect: { id: agency.id } }
    }
  });
  return res.status(201).json(route);
});

router.patch("/routes/:routeId/price", async (req, res) => {
  const schema = z.object({
    basePrice: z.coerce.number().min(1)
  });
  const parsed = schema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const agency = await getCurrentAgency(req.auth!.userId);
  if (!agency) {
    return res.status(404).json({ message: "Agency not found" });
  }

  const route = await prisma.route.findFirst({
    where: { id: req.params.routeId, agencyId: agency.id }
  });
  if (!route) {
    return res.status(404).json({ message: "Route not found for this agency." });
  }

  const updated = await prisma.route.update({
    where: { id: route.id },
    data: { basePrice: parsed.data.basePrice }
  });

  return res.json(updated);
});

router.patch("/routes/:routeId", async (req, res) => {
  const parsed = routeUpdateSchema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const agency = await getCurrentAgency(req.auth!.userId);
  if (!agency) {
    return res.status(404).json({ message: "Agency not found" });
  }

  const route = await prisma.route.findFirst({
    where: { id: req.params.routeId, agencyId: agency.id }
  });
  if (!route) {
    return res.status(404).json({ message: "Route not found for this agency." });
  }

  const updated = await prisma.route.update({
    where: { id: route.id },
    data: {
      origin: parsed.data.origin ?? undefined,
      destination: parsed.data.destination ?? undefined,
      basePrice: parsed.data.basePrice ?? undefined,
      distanceKm: parsed.data.distanceKm ?? undefined,
      status: parsed.data.status ?? undefined
    }
  });

  return res.json(updated);
});

router.patch("/routes/:routeId/status", async (req, res) => {
  const schema = z.object({
    status: z.enum(["ACTIVE", "INACTIVE"])
  });
  const parsed = schema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const agency = await getCurrentAgency(req.auth!.userId);
  if (!agency) {
    return res.status(404).json({ message: "Agency not found" });
  }

  const route = await prisma.route.findFirst({
    where: { id: req.params.routeId, agencyId: agency.id }
  });
  if (!route) {
    return res.status(404).json({ message: "Route not found for this agency." });
  }

  const updated = await prisma.route.update({
    where: { id: route.id },
    data: { status: parsed.data.status }
  });

  return res.json(updated);
});

router.delete("/routes/:routeId", async (req, res) => {
  const agency = await getCurrentAgency(req.auth!.userId);
  if (!agency) {
    return res.status(404).json({ message: "Agency not found" });
  }

  const route = await prisma.route.findFirst({
    where: { id: req.params.routeId, agencyId: agency.id }
  });
  if (!route) {
    return res.status(404).json({ message: "Route not found for this agency." });
  }

  const tripsCount = await prisma.trip.count({
    where: { routeId: route.id }
  });
  if (tripsCount > 0) {
    return res.status(409).json({ message: "Cannot delete route with existing schedules." });
  }

  await prisma.route.delete({ where: { id: route.id } });
  return res.status(204).send();
});

router.get("/buses", async (req, res) => {
  const agency = await getCurrentAgency(req.auth!.userId);
  if (!agency) {
    return res.status(404).json({ message: "Agency not found" });
  }
  const buses = await prisma.bus.findMany({ where: { agencyId: agency.id }, orderBy: { createdAt: "desc" } });
  return res.json(buses);
});

router.post("/buses", async (req, res) => {
  const parsed = busSchema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const agency = await getCurrentAgency(req.auth!.userId);
  if (!agency) {
    return res.status(404).json({ message: "Agency not found" });
  }

  const existing = await prisma.bus.findUnique({ where: { plateNumber: parsed.data.plateNumber } });
  if (existing) {
    return res.status(409).json({ message: "Bus plate number already exists." });
  }

  let resolvedDriverName = parsed.data.driverName || "";
  if (parsed.data.driverId) {
    const driver = await prisma.driver.findFirst({
      where: { id: parsed.data.driverId, agencyId: agency.id }
    });
    if (!driver) {
      return res.status(404).json({ message: "Selected driver not found for this agency." });
    }
    resolvedDriverName = driver.fullName;
  }

  if (!resolvedDriverName) {
    return res.status(400).json({ message: "Please select a driver or provide driver name." });
  }

  const bus = await prisma.bus.create({
    data: {
      plateNumber: parsed.data.plateNumber,
      model: parsed.data.model,
      capacity: parsed.data.capacity,
      driverName: resolvedDriverName,
      agencyId: agency.id
    }
  });
  return res.status(201).json(bus);
});

router.patch("/buses/:busId", async (req, res) => {
  const parsed = busUpdateSchema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const agency = await getCurrentAgency(req.auth!.userId);
  if (!agency) {
    return res.status(404).json({ message: "Agency not found" });
  }

  const bus = await prisma.bus.findFirst({
    where: { id: req.params.busId, agencyId: agency.id }
  });
  if (!bus) {
    return res.status(404).json({ message: "Bus not found for this agency." });
  }

  if (parsed.data.plateNumber && parsed.data.plateNumber !== bus.plateNumber) {
    const existing = await prisma.bus.findUnique({ where: { plateNumber: parsed.data.plateNumber } });
    if (existing) {
      return res.status(409).json({ message: "Bus plate number already exists." });
    }
  }

  let resolvedDriverName = parsed.data.driverName;
  if (parsed.data.driverId) {
    const driver = await prisma.driver.findFirst({
      where: { id: parsed.data.driverId, agencyId: agency.id }
    });
    if (!driver) {
      return res.status(404).json({ message: "Selected driver not found for this agency." });
    }
    resolvedDriverName = driver.fullName;
  }

  const updated = await prisma.bus.update({
    where: { id: bus.id },
    data: {
      plateNumber: parsed.data.plateNumber ?? undefined,
      model: parsed.data.model ?? undefined,
      capacity: parsed.data.capacity ?? undefined,
      driverName: resolvedDriverName ?? undefined
    }
  });

  return res.json(updated);
});

router.get("/drivers", async (req, res) => {
  const agency = await getCurrentAgency(req.auth!.userId);
  if (!agency) {
    return res.status(404).json({ message: "Agency not found" });
  }
  const drivers = await prisma.driver.findMany({ where: { agencyId: agency.id }, orderBy: { createdAt: "desc" } });
  return res.json(drivers);
});

router.post("/drivers", async (req, res) => {
  const parsed = driverSchema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const agency = await getCurrentAgency(req.auth!.userId);
  if (!agency) {
    return res.status(404).json({ message: "Agency not found" });
  }

  const existing = await prisma.driver.findFirst({
    where: { OR: [{ phone: parsed.data.phone }, { licenseNumber: parsed.data.licenseNumber }] }
  });
  if (existing) {
    return res.status(409).json({ message: "Driver phone or license number already exists." });
  }

  const driver = await prisma.driver.create({
    data: {
      fullName: parsed.data.fullName,
      phone: parsed.data.phone,
      licenseNumber: parsed.data.licenseNumber,
      status: parsed.data.status,
      agency: { connect: { id: agency.id } }
    }
  });
  return res.status(201).json(driver);
});

router.get("/schedules", async (req, res) => {
  const agency = await getCurrentAgency(req.auth!.userId);
  if (!agency) {
    return res.status(404).json({ message: "Agency not found" });
  }
  const schedules = await prisma.trip.findMany({
    where: { agencyId: agency.id },
    include: { route: true, bus: true },
    orderBy: { departureAt: "desc" }
  });
  return res.json(schedules);
});

router.post("/schedules", async (req, res) => {
  const parsed = scheduleSchema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const agency = await getCurrentAgency(req.auth!.userId);
  if (!agency) {
    return res.status(404).json({ message: "Agency not found" });
  }

  const route = await prisma.route.findFirst({ where: { id: parsed.data.routeId, agencyId: agency.id, status: "ACTIVE" } });
  if (!route) {
    return res.status(404).json({ message: "Active route not found for this agency." });
  }

  const bus = await prisma.bus.findFirst({ where: { id: parsed.data.busId, agencyId: agency.id } });
  if (!bus) {
    return res.status(404).json({ message: "Bus not found for this agency." });
  }

  const trip = await prisma.trip.create({
    data: {
      routeId: parsed.data.routeId,
      busId: parsed.data.busId,
      agencyId: agency.id,
      departureAt: new Date(parsed.data.departureAt),
      arrivalAt: new Date(parsed.data.arrivalAt),
      price: route.basePrice,
      seatCapacity: bus.capacity,
      status: parsed.data.status
    }
  });

  const seats = Array.from({ length: bus.capacity }).map((_, i) => ({
    tripId: trip.id,
    seatNumber: `S${String(i + 1).padStart(2, "0")}`
  }));
  await prisma.seat.createMany({ data: seats });

  const fullTrip = await prisma.trip.findUnique({
    where: { id: trip.id },
    include: { route: true, bus: true }
  });

  return res.status(201).json(fullTrip);
});

router.patch("/schedules/:tripId", async (req, res) => {
  const parsed = scheduleUpdateSchema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const agency = await getCurrentAgency(req.auth!.userId);
  if (!agency) {
    return res.status(404).json({ message: "Agency not found" });
  }

  const trip = await prisma.trip.findFirst({
    where: { id: req.params.tripId, agencyId: agency.id }
  });
  if (!trip) {
    return res.status(404).json({ message: "Schedule not found for this agency." });
  }

  const updated = await prisma.trip.update({
    where: { id: trip.id },
    data: {
      departureAt: parsed.data.departureAt ? new Date(parsed.data.departureAt) : undefined,
      arrivalAt: parsed.data.arrivalAt ? new Date(parsed.data.arrivalAt) : undefined,
      price: parsed.data.price ?? undefined,
      status: parsed.data.status ?? undefined
    },
    include: { route: true, bus: true }
  });

  return res.json(updated);
});

router.patch("/schedules/:tripId/status", async (req, res) => {
  const schema = z.object({
    status: z.enum(["SCHEDULED", "CANCELLED", "DELAYED", "COMPLETED"])
  });
  const parsed = schema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const agency = await getCurrentAgency(req.auth!.userId);
  if (!agency) {
    return res.status(404).json({ message: "Agency not found" });
  }

  const trip = await prisma.trip.findFirst({
    where: { id: req.params.tripId, agencyId: agency.id }
  });
  if (!trip) {
    return res.status(404).json({ message: "Schedule not found for this agency." });
  }

  const updated = await prisma.trip.update({
    where: { id: trip.id },
    data: { status: parsed.data.status },
    include: { route: true, bus: true }
  });

  return res.json(updated);
});

router.delete("/schedules/:tripId", async (req, res) => {
  const agency = await getCurrentAgency(req.auth!.userId);
  if (!agency) {
    return res.status(404).json({ message: "Agency not found" });
  }

  const trip = await prisma.trip.findFirst({
    where: { id: req.params.tripId, agencyId: agency.id }
  });
  if (!trip) {
    return res.status(404).json({ message: "Schedule not found for this agency." });
  }

  const bookingsCount = await prisma.booking.count({
    where: { tripId: trip.id }
  });
  if (bookingsCount > 0) {
    return res.status(409).json({ message: "Cannot delete schedule with existing bookings." });
  }

  await prisma.seat.deleteMany({ where: { tripId: trip.id } });
  await prisma.trip.delete({ where: { id: trip.id } });

  return res.status(204).send();
});

router.get("/passengers", async (req, res) => {
  const agency = await getCurrentAgency(req.auth!.userId);
  if (!agency) {
    return res.status(404).json({ message: "Agency not found" });
  }

  const bookings = await prisma.booking.findMany({
    where: { trip: { agencyId: agency.id } },
    include: {
      trip: { include: { route: true } },
      user: true,
      seat: true
    },
    orderBy: { createdAt: "desc" }
  });

  const passengers = bookings.map((booking) => ({
    bookingId: booking.id,
    bookingRef: booking.bookingRef,
    passengerName: booking.passengerName,
    passengerPhone: booking.passengerPhone,
    passengerEmail: booking.passengerEmail,
    status: booking.status,
    seatNumber: booking.seat?.seatNumber || "-",
    route: `${booking.trip.route.origin} - ${booking.trip.route.destination}`,
    departureAt: booking.trip.departureAt,
    createdAt: booking.createdAt
  }));

  return res.json(passengers);
});

router.get("/staff", async (req, res) => {
  const agency = await getCurrentAgency(req.auth!.userId);
  if (!agency) {
    return res.status(404).json({ message: "Agency not found for current user" });
  }

  const rows = await prisma.user.findMany({
    where: { role: "STAFF", agencyId: agency.id, deletedAt: null },
    include: { stationStaff: true },
    orderBy: { createdAt: "desc" }
  });

  const staff = rows.map((row) => ({
    id: row.id,
    stationName: row.stationStaff?.stationName || "-",
    createdAt: row.createdAt,
    user: {
      id: row.id,
      fullName: row.fullName,
      phone: row.phone,
      email: row.email,
      isActive: row.isActive
    }
  }));

  return res.json(staff);
});

router.post("/staff", async (req, res) => {
  const schema = z.object({
    fullName: z.string().min(2),
    phone: z.string().min(9),
    email: z.string().email().optional(),
    password: z.string().min(6),
    stationName: z.string().min(2)
  });

  const parsed = schema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const agency = await getCurrentAgency(req.auth!.userId);
  if (!agency) {
    return res.status(404).json({ message: "Agency not found for current user" });
  }

  const { fullName, phone, email, password, stationName } = parsed.data;

  const existingUser = await prisma.user.findFirst({
    where: { OR: [{ phone }, email ? { email } : undefined].filter(Boolean) as any }
  });
  if (existingUser) {
    return res.status(409).json({ message: "User with this phone/email already exists." });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        fullName,
        phone,
        email,
        passwordHash,
        role: "STAFF",
        agencyId: agency.id,
        referralCode: await generateUniqueReferralCode(tx),
        createdBy: req.auth?.userId || null
      }
    });

    return tx.stationStaff.create({
      data: {
        stationName,
        userId: user.id
      },
      include: { user: true }
    });
  });

  return res.status(201).json({
    id: created.id,
    stationName: created.stationName,
    createdAt: created.createdAt,
    user: {
      id: created.user.id,
      fullName: created.user.fullName,
      phone: created.user.phone,
      email: created.user.email,
      isActive: created.user.isActive
    }
  });
});

router.get("/settings", async (req, res) => {
  const agency = await getCurrentAgency(req.auth!.userId);
  if (!agency) {
    return res.status(404).json({ message: "Agency not found for current user" });
  }

  return res.json({
    id: agency.id,
    agencyName: agency.agencyName || agency.name,
    phone: agency.phone || "",
    email: agency.email || "",
    website: agency.website || "",
    slogan: agency.slogan || "",
    country: agency.country || "",
    province: agency.province || "",
    district: agency.district || "",
    city: agency.city || "",
    address: agency.address || "",
    galleryImages: agency.galleryImages || []
  });
});

router.put("/settings", async (req, res) => {
  const parsed = settingsSchema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const agency = await getCurrentAgency(req.auth!.userId);
  if (!agency) {
    return res.status(404).json({ message: "Agency not found for current user" });
  }

  const updated = await prisma.agency.update({
    where: { id: agency.id },
    data: {
      agencyName: parsed.data.agencyName ?? undefined,
      name: parsed.data.agencyName ?? undefined,
      phone: parsed.data.phone ?? undefined,
      email: parsed.data.email ?? undefined,
      website: parsed.data.website === "" ? null : parsed.data.website,
      slogan: parsed.data.slogan === "" ? null : parsed.data.slogan,
      country: parsed.data.country ?? undefined,
      province: parsed.data.province ?? undefined,
      district: parsed.data.district ?? undefined,
      city: parsed.data.city ?? undefined,
      address: parsed.data.address ?? undefined,
      galleryImages: parsed.data.galleryImages ?? undefined,
      updatedBy: req.auth?.userId || null
    }
  });

  return res.json(updated);
});

router.get("/manifest/:tripId", async (req, res) => {
  const manifest = await prisma.booking.findMany({
    where: { tripId: req.params.tripId, status: { in: ["PAID", "USED"] } },
    include: { seat: true }
  });

  return res.json(manifest);
});

export default router;






