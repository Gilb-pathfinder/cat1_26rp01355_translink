import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma.js";
import dayjs from "dayjs";

const router = Router();

router.get("/dashboard", async (req, res) => {
  const staff = await prisma.stationStaff.findUnique({
    where: { userId: req.auth!.userId },
    include: { user: { select: { agencyId: true } } }
  });
  if (!staff) {
    return res.status(404).json({ message: "Staff profile not found" });
  }

  const now = new Date();
  const startOfDay = dayjs(now).startOf("day").toDate();
  const endOfDay = dayjs(now).endOf("day").toDate();

  const [passengersChecked, scansToday, boardingQueue, todaysTrips] = await Promise.all([
    prisma.boardingLog.count({
      where: { staffId: staff.id }
    }),
    prisma.boardingLog.count({
      where: { staffId: staff.id, checkedAt: { gte: startOfDay, lte: endOfDay } }
    }),
    prisma.booking.count({
      where: {
        agencyId: staff.user.agencyId,
        status: "PAID",
        trip: { departureAt: { gte: now } }
      }
    }),
    prisma.trip.findMany({
      where: {
        agencyId: staff.user.agencyId,
        departureAt: { gte: startOfDay, lte: endOfDay }
      },
      select: { status: true }
    })
  ]);

  const onTimeDepartures = todaysTrips.length
    ? Math.round((todaysTrips.filter((trip) => trip.status !== "DELAYED" && trip.status !== "CANCELLED").length / todaysTrips.length) * 100)
    : 100;

  return res.json({
    passengersChecked,
    scansToday,
    boardingQueue,
    onTimeDepartures
  });
});

router.get("/queue", async (req, res) => {
  const staff = await prisma.stationStaff.findUnique({
    where: { userId: req.auth!.userId },
    include: { user: { select: { agencyId: true } } }
  });
  if (!staff) {
    return res.status(404).json({ message: "Staff profile not found" });
  }

  const queue = await prisma.booking.findMany({
    where: {
      agencyId: staff.user.agencyId,
      status: "PAID",
      trip: { departureAt: { gte: new Date() } }
    },
    include: {
      seat: true,
      trip: { include: { route: true } }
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

  const staff = await prisma.stationStaff.findUnique({
    where: { userId: req.auth!.userId },
    include: { user: { select: { agencyId: true } } }
  });
  if (!staff) {
    return res.status(404).json({ message: "Staff profile not found" });
  }

  const booking = await prisma.booking.findFirst({
    where: { qrCodePayload: parsed.data.qrCodePayload },
    include: { seat: true, trip: { include: { route: true } } }
  });

  if (!booking) {
    return res.status(404).json({ message: "Ticket not found" });
  }

  if (booking.agencyId !== staff.user.agencyId) {
    return res.status(403).json({ message: "Ticket belongs to another agency." });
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
  const staff = await prisma.stationStaff.findUnique({
    where: { userId: req.auth!.userId },
    include: { user: { select: { agencyId: true } } }
  });
  if (!staff) {
    return res.status(404).json({ message: "Staff profile not found" });
  }

  const booking = await prisma.booking.findUnique({
    where: { id: req.params.bookingId },
    include: { trip: true }
  });
  if (!booking) {
    return res.status(404).json({ message: "Ticket not found" });
  }
  if (booking.agencyId !== staff.user.agencyId) {
    return res.status(403).json({ message: "Ticket belongs to another agency." });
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
          trip: { include: { route: true } }
        }
      }
    },
    orderBy: { checkedAt: "desc" }
  });

  return res.json(logs);
});

export default router;

