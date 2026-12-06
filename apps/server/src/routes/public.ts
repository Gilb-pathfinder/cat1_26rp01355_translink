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

const defaultPlatformSettings = {
  platformName: "TransLink Rwanda",
  logoUrl: "",
  heroEyebrow: "Smart Online Bus Ticketing System",
  heroTitle: "Travel Across Rwanda Easily",
  heroSubtitle: "Book your bus ticket in seconds with TransLink Rwanda.",
  heroBackgroundImageUrl: "",
  supportEmail: "support@translink.rw",
  supportPhone: "+250 788 123 456",
  supportWhatsapp: "+250 788 123 456",
  contactAddress: "Kigali, Rwanda",
  defaultCurrency: "RWF",
  defaultCountry: "Rwanda",
  defaultCity: "Kigali",
  appStoreUrl: "",
  playStoreUrl: "",
  aboutPageUrl: "/about",
  blogUrl: "/blog",
  faqUrl: "/help",
  supportPageUrl: "/help",
  assistantBadge: "AI Powered",
  assistantTitle: "Smart booking assistant",
  assistantPanelTitle: "Smart trip help",
  assistantPlaceholder: "Ask about routes, seats, or payment"
};

router.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return res.json({ status: "ok", database: "connected" });
  } catch {
    return res.status(503).json({ status: "error", database: "disconnected" });
  }
});

router.get("/platform-settings", async (_req, res) => {
  const record = await prisma.systemSetting.findUnique({
    where: { key: "admin-settings" }
  });

  const value = record?.value && typeof record.value === "object" ? record.value : {};

  return res.json({
    platformName:
      typeof (value as Record<string, unknown>).platformName === "string"
        ? (value as Record<string, string>).platformName
        : defaultPlatformSettings.platformName,
    logoUrl:
      typeof (value as Record<string, unknown>).logoUrl === "string"
        ? (value as Record<string, string>).logoUrl
        : defaultPlatformSettings.logoUrl,
    heroEyebrow:
      typeof (value as Record<string, unknown>).heroEyebrow === "string"
        ? (value as Record<string, string>).heroEyebrow
        : defaultPlatformSettings.heroEyebrow,
    heroTitle:
      typeof (value as Record<string, unknown>).heroTitle === "string"
        ? (value as Record<string, string>).heroTitle
        : defaultPlatformSettings.heroTitle,
    heroSubtitle:
      typeof (value as Record<string, unknown>).heroSubtitle === "string"
        ? (value as Record<string, string>).heroSubtitle
        : defaultPlatformSettings.heroSubtitle,
    heroBackgroundImageUrl:
      typeof (value as Record<string, unknown>).heroBackgroundImageUrl === "string"
        ? (value as Record<string, string>).heroBackgroundImageUrl
        : defaultPlatformSettings.heroBackgroundImageUrl,
    supportEmail:
      typeof (value as Record<string, unknown>).supportEmail === "string"
        ? (value as Record<string, string>).supportEmail
        : defaultPlatformSettings.supportEmail,
    supportPhone:
      typeof (value as Record<string, unknown>).supportPhone === "string"
        ? (value as Record<string, string>).supportPhone
        : defaultPlatformSettings.supportPhone,
    supportWhatsapp:
      typeof (value as Record<string, unknown>).supportWhatsapp === "string"
        ? (value as Record<string, string>).supportWhatsapp
        : defaultPlatformSettings.supportWhatsapp,
    contactAddress:
      typeof (value as Record<string, unknown>).contactAddress === "string"
        ? (value as Record<string, string>).contactAddress
        : defaultPlatformSettings.contactAddress,
    defaultCurrency:
      typeof (value as Record<string, unknown>).defaultCurrency === "string"
        ? (value as Record<string, string>).defaultCurrency
        : defaultPlatformSettings.defaultCurrency,
    defaultCountry:
      typeof (value as Record<string, unknown>).defaultCountry === "string"
        ? (value as Record<string, string>).defaultCountry
        : defaultPlatformSettings.defaultCountry,
    defaultCity:
      typeof (value as Record<string, unknown>).defaultCity === "string"
        ? (value as Record<string, string>).defaultCity
        : defaultPlatformSettings.defaultCity,
    appStoreUrl:
      typeof (value as Record<string, unknown>).appStoreUrl === "string"
        ? (value as Record<string, string>).appStoreUrl
        : defaultPlatformSettings.appStoreUrl,
    playStoreUrl:
      typeof (value as Record<string, unknown>).playStoreUrl === "string"
        ? (value as Record<string, string>).playStoreUrl
        : defaultPlatformSettings.playStoreUrl,
    aboutPageUrl:
      typeof (value as Record<string, unknown>).aboutPageUrl === "string"
        ? (value as Record<string, string>).aboutPageUrl
        : defaultPlatformSettings.aboutPageUrl,
    blogUrl:
      typeof (value as Record<string, unknown>).blogUrl === "string"
        ? (value as Record<string, string>).blogUrl
        : defaultPlatformSettings.blogUrl,
    faqUrl:
      typeof (value as Record<string, unknown>).faqUrl === "string"
        ? (value as Record<string, string>).faqUrl
        : defaultPlatformSettings.faqUrl,
    supportPageUrl:
      typeof (value as Record<string, unknown>).supportPageUrl === "string"
        ? (value as Record<string, string>).supportPageUrl
        : defaultPlatformSettings.supportPageUrl,
    assistantBadge:
      typeof (value as Record<string, unknown>).assistantBadge === "string"
        ? (value as Record<string, string>).assistantBadge
        : defaultPlatformSettings.assistantBadge,
    assistantTitle:
      typeof (value as Record<string, unknown>).assistantTitle === "string"
        ? (value as Record<string, string>).assistantTitle
        : defaultPlatformSettings.assistantTitle,
    assistantPanelTitle:
      typeof (value as Record<string, unknown>).assistantPanelTitle === "string"
        ? (value as Record<string, string>).assistantPanelTitle
        : defaultPlatformSettings.assistantPanelTitle,
    assistantPlaceholder:
      typeof (value as Record<string, unknown>).assistantPlaceholder === "string"
        ? (value as Record<string, string>).assistantPlaceholder
        : defaultPlatformSettings.assistantPlaceholder
  });
});

router.get("/routes", async (req, res) => {
  const { origin, destination, date } = req.query;

  const dayStart = date ? dayjs(String(date)).startOf("day").toDate() : undefined;
  const dayEnd = date ? dayjs(String(date)).endOf("day").toDate() : undefined;
  const originValue = origin ? String(origin).trim() : "";
  const destinationValue = destination ? String(destination).trim() : "";

  const routeFilter = originValue && destinationValue
    ? {
        OR: [
          { origin: originValue, destination: destinationValue },
          { origin: destinationValue, destination: originValue }
        ]
      }
    : {
        origin: originValue || undefined,
        destination: destinationValue || undefined
      };

  const trips = await prisma.trip.findMany({
    where: {
      status: { notIn: ["CANCELLED", "COMPLETED"] },
      route: {
        status: "ACTIVE",
        ...routeFilter
      },
      departureAt: dayStart && dayEnd ? { gte: dayjs(dayStart).isAfter(dayjs()) ? dayStart : dayjs().toDate(), lte: dayEnd } : { gte: dayjs().toDate() }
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
      destination: true,
      agency: {
        select: {
          name: true,
          agencyName: true
        }
      }
    },
    orderBy: [{ origin: "asc" }, { destination: "asc" }]
  });

  const routeOptions = new Map<string, { origin: string; destination: string; company: string }>();

  for (const route of routes) {
    const company = route.agency.agencyName || route.agency.name;
    for (const pair of [
      { origin: route.origin, destination: route.destination },
      { origin: route.destination, destination: route.origin }
    ]) {
      const key = `${company.toLowerCase()}__${pair.origin.toLowerCase()}__${pair.destination.toLowerCase()}`;
      if (!routeOptions.has(key)) {
        routeOptions.set(key, { ...pair, company });
      }
    }
  }

  return res.json(Array.from(routeOptions.values()));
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
      orderBy: { departureAt: "desc" }
    })
  ]);

  const routeMap = new Map<
    string,
    { from: string; to: string; tripCount: number; minPrice: number; totalDurationMins: number; samples: number }
  >();

  for (const trip of trips) {
    const from = trip.route.origin.trim();
    const to = trip.route.destination.trim();
    const key = `${from.toLowerCase()}__${to.toLowerCase()}`;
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


