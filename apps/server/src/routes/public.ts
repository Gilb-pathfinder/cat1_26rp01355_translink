import { Router } from "express";
import dayjs from "dayjs";
import { prisma } from "../prisma.js";

const router = Router();

const formatDuration = (minutes: number) => {
  const safeMinutes = Math.max(0, Math.round(minutes));
  const hours = Math.floor(safeMinutes / 60);
  const mins = safeMinutes % 60;
  return `${hours}h ${mins}m`;
};

const formatRwfPrice = (value: number) =>
  `From ${Math.round(value).toLocaleString("en-US")} RWF`;

router.get("/health", (_req, res) => {
  res.json({ ok: true, service: "translink-server", timestamp: new Date().toISOString() });
});

router.get("/routes", async (req, res) => {
  const { origin, destination, date } = req.query;

  const dayStart = date ? dayjs(String(date)).startOf("day").toDate() : undefined;
  const dayEnd = date ? dayjs(String(date)).endOf("day").toDate() : undefined;

  const trips = await prisma.trip.findMany({
    where: {
      status: { notIn: ["CANCELLED", "COMPLETED"] },
      route: {
        status: "ACTIVE",
        origin: origin ? String(origin) : undefined,
        destination: destination ? String(destination) : undefined
      },
      departureAt: dayStart && dayEnd ? { gte: dayStart, lte: dayEnd } : undefined
    },
    include: {
      route: true,
      bus: true,
      agency: true,
      seats: true
    },
    orderBy: { departureAt: "asc" }
  });

  const results = trips.map((trip) => ({
    id: trip.id,
    company: trip.agency.name,
    origin: trip.route.origin,
    destination: trip.route.destination,
    departureAt: trip.departureAt,
    arrivalAt: trip.arrivalAt,
    price: trip.price,
    seatsAvailable: trip.seats.filter((seat) => !seat.isBooked).length
  }));

  return res.json(results);
});

router.get("/trips/:tripId/seats", async (req, res) => {
  const seats = await prisma.seat.findMany({
    where: { tripId: req.params.tripId },
    orderBy: { seatNumber: "asc" }
  });
  return res.json(seats);
});

router.get("/trips/:tripId", async (req, res) => {
  const trip = await prisma.trip.findUnique({
    where: { id: req.params.tripId },
    include: { route: true, bus: true, agency: true }
  });

  if (!trip) {
    return res.status(404).json({ message: "Trip not found." });
  }

  return res.json({
    id: trip.id,
    company: trip.agency.name,
    origin: trip.route.origin,
    destination: trip.route.destination,
    departureAt: trip.departureAt,
    arrivalAt: trip.arrivalAt,
    price: trip.price,
    bus: {
      id: trip.bus.id,
      plateNumber: trip.bus.plateNumber,
      model: trip.bus.model
    }
  });
});

router.get("/agencies", async (_req, res) => {
  const agencies = await prisma.agency.findMany({
    where: { deletedAt: null, status: "APPROVED" },
    select: {
      id: true,
      name: true,
      agencyName: true,
      slogan: true,
      city: true,
      phone: true,
      website: true,
      galleryImages: true
    },
    orderBy: { createdAt: "desc" }
  });

  const data = agencies.map((agency) => ({
    id: agency.id,
    name: agency.agencyName || agency.name,
    slogan: agency.slogan || "",
    city: agency.city || "",
    phone: agency.phone || "",
    website: agency.website || "",
    logo: agency.galleryImages?.[0] || "",
    galleryImages: agency.galleryImages || []
  }));

  return res.json(data);
});

router.get("/route-options", async (_req, res) => {
  const routes = await prisma.route.findMany({
    where: {
      status: "ACTIVE",
      agency: { deletedAt: null, status: "APPROVED" }
    },
    select: {
      origin: true,
      destination: true
    },
    orderBy: [{ origin: "asc" }, { destination: "asc" }]
  });

  return res.json(routes);
});

router.get("/landing", async (_req, res) => {
  const [approvedAgencyCount, routeCount, paidPassengerCount, trips] = await Promise.all([
    prisma.agency.count({
      where: { deletedAt: null, status: "APPROVED" }
    }),
    prisma.route.count({
      where: { status: "ACTIVE", agency: { deletedAt: null, status: "APPROVED" } }
    }),
    prisma.booking.count({
      where: {
        status: "PAID",
        trip: { agency: { deletedAt: null, status: "APPROVED" } }
      }
    }),
    prisma.trip.findMany({
      where: {
        status: { notIn: ["CANCELLED", "COMPLETED"] },
        agency: { deletedAt: null, status: "APPROVED" },
        route: { status: "ACTIVE" }
      },
      include: { route: true },
      orderBy: { departureAt: "asc" }
    })
  ]);

  const routeMap = new Map<
    string,
    { from: string; to: string; tripCount: number; minPrice: number; totalDurationMins: number; samples: number }
  >();

  for (const trip of trips) {
    const from = trip.route.origin;
    const to = trip.route.destination;
    const key = `${from}__${to}`;
    const durationMins = dayjs(trip.arrivalAt).diff(dayjs(trip.departureAt), "minute");
    const current = routeMap.get(key);

    if (!current) {
      routeMap.set(key, {
        from,
        to,
        tripCount: 1,
        minPrice: trip.price,
        totalDurationMins: durationMins,
        samples: 1
      });
      continue;
    }

    current.tripCount += 1;
    current.minPrice = Math.min(current.minPrice, trip.price);
    current.totalDurationMins += durationMins;
    current.samples += 1;
  }

  const popularRoutes = Array.from(routeMap.values())
    .sort((a, b) => b.tripCount - a.tripCount)
    .slice(0, 3)
    .map((route) => ({
      from: route.from,
      to: route.to,
      time: formatDuration(route.totalDurationMins / Math.max(route.samples, 1)),
      price: formatRwfPrice(route.minPrice),
      tripCount: route.tripCount
    }));

  return res.json({
    stats: {
      approvedAgencyCount,
      routeCount,
      paidPassengerCount
    },
    popularRoutes,
    defaultSearch: popularRoutes[0]
      ? {
          origin: popularRoutes[0].from,
          destination: popularRoutes[0].to
        }
      : null
  });
});

export default router;
