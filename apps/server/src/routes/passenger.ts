import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { generateBookingRef } from "../utils/security.js";
import { generateUniqueReferralCode } from "../utils/referral.js";

const router = Router();

router.get("/profile", async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.auth!.userId },
    select: { id: true, fullName: true, phone: true, email: true, role: true, createdAt: true }
  });

  if (!user) {
    return res.status(404).json({ message: "Passenger not found." });
  }

  return res.json(user);
});

router.put("/profile", async (req, res) => {
  const schema = z.object({
    fullName: z.string().min(2),
    phone: z.string().min(9)
  });
  const parsed = schema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const existingPhoneOwner = await prisma.user.findFirst({
    where: { phone: parsed.data.phone, id: { not: req.auth!.userId } },
    select: { id: true }
  });
  if (existingPhoneOwner) {
    return res.status(409).json({ message: "Phone number already in use." });
  }

  const currentUser = await prisma.user.findUnique({
    where: { id: req.auth!.userId },
    select: { referralCode: true }
  });

  const updated = await prisma.user.update({
    where: { id: req.auth!.userId },
    data: {
      fullName: parsed.data.fullName,
      phone: parsed.data.phone,
      referralCode: currentUser?.referralCode ?? (await generateUniqueReferralCode(prisma))
    },
    select: { id: true, fullName: true, phone: true, email: true, role: true }
  });

  return res.json(updated);
});

router.post("/bookings", async (req, res) => {
  const schema = z.object({
    tripId: z.string(),
    seatId: z.string(),
    passengerName: z.string().min(2),
    passengerPhone: z.string().min(9),
    passengerEmail: z.string().email().optional(),
    passengerIdNo: z.string().optional()
  });

  const parsed = schema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const seat = await prisma.seat.findUnique({
    where: { id: parsed.data.seatId },
    include: { trip: true }
  });
  if (!seat || seat.isBooked || seat.tripId !== parsed.data.tripId) {
    return res.status(409).json({ message: "Seat unavailable" });
  }
  if (new Date(seat.trip.departureAt).getTime() <= Date.now()) {
    return res.status(409).json({ message: "This trip has already departed." });
  }

  const booking = await prisma.$transaction(async (tx) => {
    await tx.seat.update({
      where: { id: parsed.data.seatId },
      data: { isBooked: true }
    });

    return tx.booking.create({
      data: {
        bookingRef: generateBookingRef(),
        userId: req.auth!.userId,
        tripId: parsed.data.tripId,
        agencyId: seat.trip.agencyId,
        seatId: parsed.data.seatId,
        passengerName: parsed.data.passengerName,
        passengerPhone: parsed.data.passengerPhone,
        passengerEmail: parsed.data.passengerEmail,
        passengerIdNo: parsed.data.passengerIdNo,
        qrCodePayload: `TRW|${Date.now()}|${parsed.data.tripId}|${parsed.data.seatId}`
      }
    });
  });

  return res.status(201).json(booking);
});

router.post("/bookings/:bookingId/pay", async (req, res) => {
  const schema = z.object({
    method: z.enum(["MTN_MOMO", "AIRTEL_MONEY", "CARD", "USSD"]),
    payerPhone: z.string().min(9)
  });

  const parsed = schema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const booking = await prisma.booking.findUnique({ where: { id: req.params.bookingId }, include: { trip: true } });
  if (!booking || booking.userId !== req.auth!.userId) {
    return res.status(404).json({ message: "Booking not found" });
  }
  if (booking.status === "PAID") {
    return res.status(409).json({ message: "Booking already paid." });
  }
  if (new Date(booking.trip.departureAt).getTime() <= Date.now()) {
    return res.status(409).json({ message: "This trip has already departed." });
  }

  const existingPayment = await prisma.payment.findUnique({ where: { bookingId: booking.id } });
  if (existingPayment) {
    return res.status(409).json({ message: "Payment already exists for this booking." });
  }

  const payment = await prisma.$transaction(async (tx) => {
    const createdPayment = await tx.payment.create({
      data: {
        bookingId: booking.id,
        amount: booking.trip.price,
        method: parsed.data.method,
        payerPhone: parsed.data.payerPhone,
        providerRef: `PAY-${Math.random().toString(36).slice(2, 10).toUpperCase()}`
      }
    });

    await tx.booking.update({
      where: { id: booking.id },
      data: { status: "PAID" }
    });

    const config = await tx.serviceChargeConfig.findUnique({
      where: { agencyId: booking.agencyId }
    });
    const rate = config?.isActive ? config.rate : 0;
    const feeAmount = booking.trip.price * (rate / 100);

    await tx.gainedFee.create({
      data: {
        paymentId: createdPayment.id,
        bookingId: booking.id,
        agencyId: booking.agencyId,
        serviceChargeConfigId: config?.id,
        rate,
        grossAmount: booking.trip.price,
        feeAmount,
        netAmount: booking.trip.price - feeAmount,
        paidAt: createdPayment.createdAt
      }
    });

    return createdPayment;
  });

  return res.status(201).json(payment);
});

router.get("/my-tickets", async (req, res) => {
  const bookings = await prisma.booking.findMany({
    where: { userId: req.auth!.userId },
    include: {
      trip: { include: { route: true, agency: true } },
      seat: true,
      payment: true
    },
    orderBy: { createdAt: "desc" }
  });

  return res.json(bookings);
});

router.get("/tracking/:bookingId", async (req, res) => {
  const booking = await prisma.booking.findUnique({
    where: { id: req.params.bookingId },
    include: {
      trip: { include: { route: true, bus: true } }
    }
  });

  if (!booking || booking.userId !== req.auth!.userId) {
    return res.status(404).json({ message: "Ticket not found" });
  }

  return res.json({
    bookingId: booking.id,
    busPlate: booking.trip.bus.plateNumber,
    route: `${booking.trip.route.origin} - ${booking.trip.route.destination}`,
    estimatedArrival: booking.trip.arrivalAt,
    liveLocation: {
      lat: -1.9441,
      lng: 30.0619,
      label: "Kigali City"
    }
  });
});

export default router;

