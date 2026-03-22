import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma.js";
import dayjs from "dayjs";

const router = Router();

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

const getCurrentStaff = async (userId: string) => {
  return prisma.stationStaff.findUnique({
    where: { userId },
    include: { station: true, user: { select: { agencyId: true } } }
  });
};

const getStaffStationName = (staff: Awaited<ReturnType<typeof getCurrentStaff>>) =>
  staff?.station?.name || staff?.stationName || "";

router.get("/dashboard", async (req, res) => {
  const staff = await getCurrentStaff(req.auth!.userId);
  if (!staff) {
    return res.status(404).json({ message: "Staff profile not found" });
  }

  const stationName = getStaffStationName(staff);
  const now = new Date();
  const startOfDay = dayjs(now).startOf("day").toDate();
  const endOfDay = dayjs(now).endOf("day").toDate();

  const [passengersChecked, scansToday, boardingQueue, todaysTrips] = await Promise.all([
    prisma.boardingLog.count({ where: { staffId: staff.id } }),
    prisma.boardingLog.count({ where: { staffId: staff.id, checkedAt: { gte: startOfDay, lte: endOfDay } } }),
    prisma.booking.count({
      where: {
        agencyId: staff.user.agencyId,
        status: "PAID",
        trip: {
          departureAt: { gte: now },
          OR: [
            staff.stationId ? { stationId: staff.stationId } : undefined,
            stationName ? { route: { origin: stationName } } : undefined
          ].filter(Boolean) as any
        }
      }
    }),
    prisma.trip.findMany({
      where: {
        agencyId: staff.user.agencyId,
        departureAt: { gte: startOfDay, lte: endOfDay },
        OR: [
          staff.stationId ? { stationId: staff.stationId } : undefined,
          stationName ? { route: { origin: stationName } } : undefined
        ].filter(Boolean) as any
      },
      select: { status: true }
    })
  ]);

  const onTimeDepartures = todaysTrips.length
    ? Math.round((todaysTrips.filter((trip) => trip.status !== "DELAYED" && trip.status !== "CANCELLED").length / todaysTrips.length) * 100)
    : 100;

  return res.json({
    stationId: staff.stationId,
    stationName,
    passengersChecked,
    scansToday,
    boardingQueue,
    onTimeDepartures
  });
});

router.get("/routes", async (req, res) => {
  const staff = await getCurrentStaff(req.auth!.userId);
  if (!staff) {
    return res.status(404).json({ message: "Staff profile not found" });
  }

  const routes = await prisma.route.findMany({
    where: {
      agencyId: staff.user.agencyId,
      status: "ACTIVE"
    },
    orderBy: { createdAt: "desc" }
  });

  return res.json(routes);
});

router.get("/buses", async (req, res) => {
  const staff = await getCurrentStaff(req.auth!.userId);
  if (!staff) {
    return res.status(404).json({ message: "Staff profile not found" });
  }

  const buses = await prisma.bus.findMany({
    where: { agencyId: staff.user.agencyId },
    orderBy: { createdAt: "desc" }
  });

  return res.json(buses);
});

router.get("/schedules", async (req, res) => {
  const staff = await getCurrentStaff(req.auth!.userId);
  if (!staff) {
    return res.status(404).json({ message: "Staff profile not found" });
  }

  const stationName = getStaffStationName(staff);
  const schedules = await prisma.trip.findMany({
    where: {
      agencyId: staff.user.agencyId,
      OR: [
        staff.stationId ? { stationId: staff.stationId } : undefined,
        stationName ? { route: { origin: stationName } } : undefined
      ].filter(Boolean) as any
    },
    include: { route: true, bus: true, station: true },
    orderBy: { departureAt: "desc" }
  });

  return res.json(schedules);
});

router.post("/schedules", async (req, res) => {
  const parsed = scheduleSchema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const staff = await getCurrentStaff(req.auth!.userId);
  if (!staff) {
    return res.status(404).json({ message: "Staff profile not found" });
  }
  if (!staff.stationId) {
    return res.status(400).json({ message: "Staff member is not assigned to a station." });
  }

  const route = await prisma.route.findFirst({
    where: { id: parsed.data.routeId, agencyId: staff.user.agencyId, status: "ACTIVE" }
  });
  if (!route) {
    return res.status(404).json({ message: "Created route not found for this agency." });
  }

  const bus = await prisma.bus.findFirst({ where: { id: parsed.data.busId, agencyId: staff.user.agencyId } });
  if (!bus) {
    return res.status(404).json({ message: "Bus not found for this agency." });
  }

  const trip = await prisma.trip.create({
    data: {
      routeId: parsed.data.routeId,
      busId: parsed.data.busId,
      agencyId: staff.user.agencyId!,
      stationId: staff.stationId,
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
    include: { route: true, bus: true, station: true }
  });

  return res.status(201).json(fullTrip);
});

router.patch("/schedules/:tripId", async (req, res) => {
  const parsed = scheduleUpdateSchema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const staff = await getCurrentStaff(req.auth!.userId);
  if (!staff) {
    return res.status(404).json({ message: "Staff profile not found" });
  }

  const trip = await prisma.trip.findFirst({
    where: { id: req.params.tripId, agencyId: staff.user.agencyId, ...(staff.stationId ? { stationId: staff.stationId } : {}) }
  });
  if (!trip) {
    return res.status(404).json({ message: "Schedule not found for this station." });
  }

  const updated = await prisma.trip.update({
    where: { id: trip.id },
    data: {
      departureAt: parsed.data.departureAt ? new Date(parsed.data.departureAt) : undefined,
      arrivalAt: parsed.data.arrivalAt ? new Date(parsed.data.arrivalAt) : undefined,
      price: parsed.data.price ?? undefined,
      status: parsed.data.status ?? undefined
    },
    include: { route: true, bus: true, station: true }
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

  const staff = await getCurrentStaff(req.auth!.userId);
  if (!staff) {
    return res.status(404).json({ message: "Staff profile not found" });
  }

  const trip = await prisma.trip.findFirst({
    where: { id: req.params.tripId, agencyId: staff.user.agencyId, ...(staff.stationId ? { stationId: staff.stationId } : {}) }
  });
  if (!trip) {
    return res.status(404).json({ message: "Schedule not found for this station." });
  }

  const updated = await prisma.trip.update({
    where: { id: trip.id },
    data: { status: parsed.data.status },
    include: { route: true, bus: true, station: true }
  });

  return res.json(updated);
});

router.delete("/schedules/:tripId", async (req, res) => {
  const staff = await getCurrentStaff(req.auth!.userId);
  if (!staff) {
    return res.status(404).json({ message: "Staff profile not found" });
  }

  const trip = await prisma.trip.findFirst({
    where: { id: req.params.tripId, agencyId: staff.user.agencyId, ...(staff.stationId ? { stationId: staff.stationId } : {}) }
  });
  if (!trip) {
    return res.status(404).json({ message: "Schedule not found for this station." });
  }

  const bookingsCount = await prisma.booking.count({ where: { tripId: trip.id } });
  if (bookingsCount > 0) {
    return res.status(409).json({ message: "Cannot delete schedule with existing bookings." });
  }

  await prisma.seat.deleteMany({ where: { tripId: trip.id } });
  await prisma.trip.delete({ where: { id: trip.id } });

  return res.status(204).send();
});

router.get("/queue", async (req, res) => {
  const staff = await getCurrentStaff(req.auth!.userId);
  if (!staff) {
    return res.status(404).json({ message: "Staff profile not found" });
  }

  const stationName = getStaffStationName(staff);
  const queue = await prisma.booking.findMany({
    where: {
      agencyId: staff.user.agencyId,
      status: "PAID",
      trip: {
        departureAt: { gte: new Date() },
        OR: [
          staff.stationId ? { stationId: staff.stationId } : undefined,
          stationName ? { route: { origin: stationName } } : undefined
        ].filter(Boolean) as any
      }
    },
    include: {
      seat: true,
      trip: { include: { route: true, station: true } }
    },
    orderBy: { createdAt: "asc" }
  });

  return res.json(queue);
});

router.post("/scan", async (req, res) => {
  const schema = z.object({ qrCodePayload: z.string().min(3) });
  const parsed = schema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const staff = await getCurrentStaff(req.auth!.userId);
  if (!staff) {
    return res.status(404).json({ message: "Staff profile not found" });
  }

  const stationName = getStaffStationName(staff);
  const booking = await prisma.booking.findFirst({
    where: { qrCodePayload: parsed.data.qrCodePayload },
    include: { seat: true, trip: { include: { route: true, station: true } } }
  });

  if (!booking) {
    return res.status(404).json({ message: "Ticket not found" });
  }
  if (booking.agencyId !== staff.user.agencyId) {
    return res.status(403).json({ message: "Ticket belongs to another agency." });
  }
  if ((staff.stationId && booking.trip.stationId !== staff.stationId) || (!staff.stationId && stationName && booking.trip.route.origin !== stationName)) {
    return res.status(403).json({ message: "Ticket belongs to another station." });
  }
  if (booking.status === "CANCELLED") {
    return res.status(400).json({ message: "Ticket is cancelled." });
  }
  if (booking.status === "USED") {
    return res.status(400).json({ message: "Ticket already used." });
  }
  if (booking.status !== "PAID") {
    return res.status(400).json({ message: "Ticket is not paid yet." });
  }
  if (booking.trip.departureAt.getTime() < Date.now()) {
    return res.status(400).json({ message: "Ticket expired (departure time has passed)." });
  }

  return res.json({ valid: true, booking });
});

router.post("/board/:bookingId", async (req, res) => {
  const staff = await getCurrentStaff(req.auth!.userId);
  if (!staff) {
    return res.status(404).json({ message: "Staff profile not found" });
  }

  const stationName = getStaffStationName(staff);
  const booking = await prisma.booking.findUnique({
    where: { id: req.params.bookingId },
    include: { trip: { include: { route: true, station: true } } }
  });
  if (!booking) {
    return res.status(404).json({ message: "Ticket not found" });
  }
  if (booking.agencyId !== staff.user.agencyId) {
    return res.status(403).json({ message: "Ticket belongs to another agency." });
  }
  if ((staff.stationId && booking.trip.stationId !== staff.stationId) || (!staff.stationId && stationName && booking.trip.route.origin !== stationName)) {
    return res.status(403).json({ message: "Ticket belongs to another station." });
  }
  if (booking.status !== "PAID") {
    return res.status(400).json({ message: "Ticket not eligible for boarding" });
  }
  if (booking.trip.departureAt.getTime() < Date.now()) {
    return res.status(400).json({ message: "Ticket expired (departure time has passed)." });
  }

  const [log] = await prisma.$transaction([
    prisma.boardingLog.create({
      data: {
        bookingId: booking.id,
        staffId: staff.id,
        boardingStatus: "BOARDED"
      }
    }),
    prisma.booking.update({ where: { id: booking.id }, data: { status: "USED" } })
  ]);

  return res.status(201).json(log);
});

router.get("/logs", async (req, res) => {
  const staff = await prisma.stationStaff.findUnique({ where: { userId: req.auth!.userId } });
  if (!staff) {
    return res.status(404).json({ message: "Staff profile not found" });
  }

  const logs = await prisma.boardingLog.findMany({
    where: { staffId: staff.id },
    include: {
      booking: {
        include: {
          seat: true,
          trip: { include: { route: true, station: true } }
        }
      }
    },
    orderBy: { checkedAt: "desc" }
  });

  return res.json(logs);
});

export default router;



