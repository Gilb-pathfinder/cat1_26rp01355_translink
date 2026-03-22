import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { generateUniqueReferralCode } from "../utils/referral.js";

const router = Router();
const createAgencySchema = z.object({
  agencyName: z.string().min(2),
  agencyCode: z.string().min(2),
  tin: z.string().min(3),
  licenseNumber: z.string().min(3),
  registrationNumber: z.string().min(2),
  phone: z.string().min(9),
  email: z.string().email(),
  website: z.string().url().optional().or(z.literal("")),
  country: z.string().min(2),
  province: z.string().min(2),
  district: z.string().min(2),
  city: z.string().min(2),
  address: z.string().min(2),
  fleetSize: z.coerce.number().int().min(1).optional(),
  busTypes: z.string().min(2).optional(),
  seatCapacity: z.coerce.number().int().min(1).optional(),
  bankName: z.string().min(2),
  bankAccount: z.string().min(2),
  momoNumber: z.string().min(9),
  commissionRate: z.coerce.number().min(0).max(100).optional(),
  status: z.enum(["PENDING", "APPROVED", "SUSPENDED"]).optional().default("APPROVED")
});
const createUserSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(9),
  email: z.string().email().optional(),
  password: z.string().min(6),
  role: z.enum(["PASSENGER", "AGENCY", "STAFF", "ADMIN"]),
  agencyId: z.string().min(1).optional()
});
const updateUserSchema = z.object({
  fullName: z.string().min(2).optional(),
  phone: z.string().min(9).optional(),
  email: z.string().email().nullable().optional(),
  password: z.string().min(6).optional(),
  role: z.enum(["PASSENGER", "AGENCY", "STAFF", "ADMIN"]).optional(),
  agencyId: z.string().min(1).optional(),
  isActive: z.boolean().optional()
});
const commissionRateSchema = z.object({
  commissionRate: z.coerce.number().min(0).max(100)
});

const roleRequiresAgency = (role: "PASSENGER" | "AGENCY" | "STAFF" | "ADMIN") => role === "AGENCY" || role === "STAFF";

const tripSchema = z.object({
  agencyId: z.string().min(1).optional(),
  routeId: z.string().min(1),
  busId: z.string().min(1),
  departureAt: z.string().datetime(),
  arrivalAt: z.string().datetime(),
  price: z.coerce.number().min(1).optional(),
  seatCapacity: z.coerce.number().int().min(1).optional(),
  status: z.string().optional().default("SCHEDULED")
});
const tripUpdateSchema = z.object({
  agencyId: z.string().min(1).optional(),
  routeId: z.string().min(1).optional(),
  busId: z.string().min(1).optional(),
  departureAt: z.string().datetime().optional(),
  arrivalAt: z.string().datetime().optional(),
  price: z.coerce.number().min(1).optional(),
  seatCapacity: z.coerce.number().int().min(1).optional(),
  status: z.string().optional()
});
const adminSettingsSchema = z.object({
  platformName: z.string().min(2),
  logoUrl: z.string().url().optional().or(z.literal("")),
  heroEyebrow: z.string().min(2),
  heroTitle: z.string().min(2),
  heroSubtitle: z.string().min(2),
  heroBackgroundImageUrl: z.string().url().optional().or(z.literal("")),
  supportEmail: z.string().email(),
  supportPhone: z.string().min(9),
  supportWhatsapp: z.string().min(9),
  contactAddress: z.string().min(2),
  defaultCurrency: z.string().min(2),
  paymentGateway: z.string().min(2),
  defaultCountry: z.string().min(2),
  defaultCity: z.string().min(2),
  appStoreUrl: z.string().url().optional().or(z.literal("")),
  playStoreUrl: z.string().url().optional().or(z.literal("")),
  aboutPageUrl: z.string().min(1),
  blogUrl: z.string().min(1),
  faqUrl: z.string().min(1),
  supportPageUrl: z.string().min(1),
  assistantBadge: z.string().min(2),
  assistantTitle: z.string().min(2),
  assistantPanelTitle: z.string().min(2),
  assistantPlaceholder: z.string().min(2),
  qrValidation: z.boolean(),
  agencyAutoApproval: z.boolean(),
  bookingWindowDays: z.coerce.number().int().min(1).max(365),
  maxTicketsPerBooking: z.coerce.number().int().min(1).max(20)
});

const defaultAdminSettings = {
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
  paymentGateway: "MoMo + Card",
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
  assistantPlaceholder: "Ask about routes, seats, or payment",
  qrValidation: true,
  agencyAutoApproval: false,
  bookingWindowDays: 30,
  maxTicketsPerBooking: 5
};

type AdminNotificationItem = {
  id: string;
  title: string;
  detail: string;
  type: "Action Required" | "Warning" | "Info" | "Update";
  createdAt: Date;
  time: string;
  isRead: boolean;
};

type AdminNotificationState = {
  readIds: string[];
  deletedIds: string[];
};

const formatNotificationTime = (date: Date) => {
  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.max(0, Math.floor(diffMs / 60000));
  if (diffMinutes < 1) return "just now";
  if (diffMinutes < 60) return `${diffMinutes} min${diffMinutes === 1 ? "" : "s"} ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? "" : "s"} ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} day${diffDays === 1 ? "" : "s"} ago`;
};

const getAdminNotificationStateKey = (userId: string) => "admin-notifications-state:" + userId;

const getAdminNotificationState = async (userId: string): Promise<AdminNotificationState> => {
  const record = await prisma.systemSetting.findUnique({
    where: { key: getAdminNotificationStateKey(userId) }
  });

  if (!record?.value || typeof record.value !== "object" || Array.isArray(record.value)) {
    return { readIds: [], deletedIds: [] };
  }

  const value = record.value as { readIds?: unknown; deletedIds?: unknown };
  return {
    readIds: Array.isArray(value.readIds) ? value.readIds.filter((item): item is string => typeof item === "string") : [],
    deletedIds: Array.isArray(value.deletedIds) ? value.deletedIds.filter((item): item is string => typeof item === "string") : []
  };
};

const saveAdminNotificationState = async (userId: string, state: AdminNotificationState) => {
  await prisma.systemSetting.upsert({
    where: { key: getAdminNotificationStateKey(userId) },
    update: { value: state },
    create: {
      key: getAdminNotificationStateKey(userId),
      value: state
    }
  });
};

const buildAdminNotifications = async (userId: string) => {
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekStart = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);

  const [
    pendingAgencies,
    recentPendingPayments,
    bookingsLastHour,
    bookingsPrevHour,
    weeklyPayments,
    approvedTodayAgencies,
    notificationState
  ] = await Promise.all([
    prisma.agency.findMany({
      where: { deletedAt: null, status: "PENDING" },
      orderBy: { createdAt: "desc" },
      take: 6,
      select: { id: true, agencyName: true, name: true, createdAt: true }
    }),
    prisma.payment.findMany({
      where: { status: { not: "SUCCESS" } },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: { id: true, method: true, status: true, createdAt: true }
    }),
    prisma.booking.count({
      where: { createdAt: { gte: oneHourAgo } }
    }),
    prisma.booking.count({
      where: { createdAt: { gte: twoHoursAgo, lt: oneHourAgo } }
    }),
    prisma.payment.findMany({
      where: { status: "SUCCESS", createdAt: { gte: weekStart } },
      orderBy: { createdAt: "desc" },
      select: { id: true, amount: true, createdAt: true }
    }),
    prisma.agency.findMany({
      where: { deletedAt: null, status: "APPROVED", updatedAt: { gte: todayStart } },
      orderBy: { updatedAt: "desc" },
      select: { id: true, agencyName: true, name: true, updatedAt: true }
    }),
    getAdminNotificationState(userId)
  ]);

  const readIds = new Set(notificationState.readIds);
  const deletedIds = new Set(notificationState.deletedIds);

  const notifications: AdminNotificationItem[] = pendingAgencies.map((agency) => ({
    id: `agency-${agency.id}`,
    title: "New Agency Approval Request",
    detail: `${agency.agencyName || agency.name} submitted documents for verification.`,
    type: "Action Required",
    createdAt: agency.createdAt,
    time: formatNotificationTime(agency.createdAt),
    isRead: readIds.has(`agency-${agency.id}`)
  }));

  for (const payment of recentPendingPayments) {
    const id = `payment-${payment.id}`;
    notifications.push({
      id,
      title: "Payment Gateway Delay",
      detail: `${payment.method.replace(/_/g, " ")} payment is still ${payment.status.toLowerCase()}.`,
      type: "Warning",
      createdAt: payment.createdAt,
      time: formatNotificationTime(payment.createdAt),
      isRead: readIds.has(id)
    });
  }

  if (bookingsLastHour > 0) {
    const changePercent =
      bookingsPrevHour > 0
        ? Math.round(((bookingsLastHour - bookingsPrevHour) / bookingsPrevHour) * 100)
        : 100;
    const id = `traffic-bookings-${now.toISOString().slice(0, 13)}`;
    notifications.push({
      id,
      title: "High Traffic Notice",
      detail:
        bookingsPrevHour > 0
          ? `Trip booking volume changed by ${changePercent}% in the last hour.`
          : `Trip booking volume reached ${bookingsLastHour} bookings in the last hour.`,
      type: "Info",
      createdAt: now,
      time: formatNotificationTime(now),
      isRead: readIds.has(id)
    });
  }

  if (weeklyPayments.length > 0) {
    const latestWeeklyPayment = weeklyPayments[0];
    const weeklyRevenue = weeklyPayments.reduce((sum, payment) => sum + payment.amount, 0);
    const id = `weekly-revenue-${latestWeeklyPayment.createdAt.toISOString().slice(0, 10)}`;
    notifications.push({
      id,
      title: "Weekly Revenue Report Ready",
      detail: `This week's successful payments total ${Math.round(weeklyRevenue).toLocaleString("en-US")} RWF.`,
      type: "Update",
      createdAt: latestWeeklyPayment.createdAt,
      time: formatNotificationTime(latestWeeklyPayment.createdAt),
      isRead: readIds.has(id)
    });
  }

  if (approvedTodayAgencies.length > 0) {
    const latestApprovedAgency = approvedTodayAgencies[0];
    const id = `resolved-agencies-${todayStart.toISOString().slice(0, 10)}`;
    notifications.push({
      id,
      title: "Agency Approvals Completed",
      detail:
        approvedTodayAgencies.length === 1
          ? `${latestApprovedAgency.agencyName || latestApprovedAgency.name} was approved today.`
          : `${approvedTodayAgencies.length} agencies were approved today. Latest approval: ${latestApprovedAgency.agencyName || latestApprovedAgency.name}.`,
      type: "Update",
      createdAt: latestApprovedAgency.updatedAt,
      time: formatNotificationTime(latestApprovedAgency.updatedAt),
      isRead: readIds.has(id)
    });
  }

  const orderedNotifications = notifications
    .filter((item) => !deletedIds.has(item.id))
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 20);

  return {
    notifications: orderedNotifications,
    stats: {
      unread: orderedNotifications.filter((item) => !item.isRead).length,
      actionRequired: orderedNotifications.filter((item) => item.type === "Action Required").length,
      resolvedToday: approvedTodayAgencies.length
    }
  };
};

router.get("/dashboard", async (_req, res) => {
  const [users, agencies, trips, bookings, payments] = await Promise.all([
    prisma.user.count(),
    prisma.agency.count(),
    prisma.trip.count(),
    prisma.booking.count(),
    prisma.payment.aggregate({ _sum: { amount: true } })
  ]);

  return res.json({
    users,
    agencies,
    trips,
    bookings,
    revenue: payments._sum.amount || 0
  });
});

router.get("/reports", async (req, res) => {
  const from = typeof req.query.from === "string" ? req.query.from : "";
  const to = typeof req.query.to === "string" ? req.query.to : "";

  if (!from || !to) {
    return res.status(400).json({ message: "from and to query parameters are required." });
  }

  const fromDate = new Date(from + "T00:00:00");
  const toDate = new Date(to + "T23:59:59.999");

  if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) {
    return res.status(400).json({ message: "Invalid date range." });
  }

  const [
    totalUsers,
    passengerUsers,
    systemUsers,
    totalAgencies,
    approvedAgencies,
    pendingAgencies,
    totalTrips,
    totalBookings,
    paidBookings,
    successfulPayments,
    gainedFees
  ] = await Promise.all([
    prisma.user.count({ where: { deletedAt: null, createdAt: { gte: fromDate, lte: toDate } } }),
    prisma.user.count({ where: { deletedAt: null, role: "PASSENGER", createdAt: { gte: fromDate, lte: toDate } } }),
    prisma.user.count({ where: { deletedAt: null, role: { not: "PASSENGER" }, createdAt: { gte: fromDate, lte: toDate } } }),
    prisma.agency.count({ where: { deletedAt: null, createdAt: { gte: fromDate, lte: toDate } } }),
    prisma.agency.count({ where: { deletedAt: null, status: "APPROVED", createdAt: { gte: fromDate, lte: toDate } } }),
    prisma.agency.count({ where: { deletedAt: null, status: "PENDING", createdAt: { gte: fromDate, lte: toDate } } }),
    prisma.trip.count({ where: { departureAt: { gte: fromDate, lte: toDate } } }),
    prisma.booking.count({ where: { createdAt: { gte: fromDate, lte: toDate } } }),
    prisma.booking.count({ where: { createdAt: { gte: fromDate, lte: toDate }, status: "PAID" } }),
    prisma.payment.aggregate({
      where: { status: "SUCCESS", createdAt: { gte: fromDate, lte: toDate } },
      _sum: { amount: true }
    }),
    prisma.gainedFee.aggregate({
      where: { paidAt: { gte: fromDate, lte: toDate } },
      _sum: { feeAmount: true, netAmount: true }
    })
  ]);

  return res.json({
    range: { from, to },
    overview: {
      totalUsers,
      passengerUsers,
      systemUsers,
      totalAgencies,
      approvedAgencies,
      pendingAgencies,
      totalTrips,
      totalBookings,
      paidBookings,
      revenue: successfulPayments._sum.amount || 0,
      gainedFees: gainedFees._sum.feeAmount || 0,
      netToAgencies: gainedFees._sum.netAmount || 0
    }
  });
});

router.get("/notifications", async (req, res) => {
  const userId = req.auth?.userId;
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized." });
  }

  const payload = await buildAdminNotifications(userId);
  return res.json(payload);
});

router.patch("/notifications/:notificationId/read", async (req, res) => {
  const userId = req.auth?.userId;
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized." });
  }

  const state = await getAdminNotificationState(userId);
  const readIds = Array.from(new Set([...state.readIds, req.params.notificationId]));
  await saveAdminNotificationState(userId, {
    readIds,
    deletedIds: state.deletedIds
  });

  return res.status(204).send();
});

router.delete("/notifications/:notificationId", async (req, res) => {
  const userId = req.auth?.userId;
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized." });
  }

  const state = await getAdminNotificationState(userId);
  const deletedIds = Array.from(new Set([...state.deletedIds, req.params.notificationId]));
  await saveAdminNotificationState(userId, {
    readIds: state.readIds,
    deletedIds
  });

  return res.status(204).send();
});

router.get("/settings", async (_req, res) => {
  const record = await prisma.systemSetting.findUnique({
    where: { key: "admin-settings" }
  });

  return res.json({
    ...defaultAdminSettings,
    ...(record?.value && typeof record.value === "object" ? record.value : {})
  });
});

router.put("/settings", async (req, res) => {
  const parsed = adminSettingsSchema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const settings = await prisma.systemSetting.upsert({
    where: { key: "admin-settings" },
    update: { value: parsed.data },
    create: {
      key: "admin-settings",
      value: parsed.data
    }
  });

  return res.json(settings.value);
});

router.get("/stations", async (_req, res) => {
  const stations = await prisma.$queryRaw<Array<{
    id: string;
    name: string;
    city: string | null;
    createdAt: Date;
    agencyId: string;
    agencyName: string | null;
    fallbackName: string;
    agencyCity: string | null;
    staffCount: number | bigint;
    timetableCount: number | bigint;
  }>>`
    SELECT
      s."id",
      s."name",
      s."city",
      s."createdAt",
      a."id" AS "agencyId",
      a."agencyName" AS "agencyName",
      a."name" AS "fallbackName",
      a."city" AS "agencyCity",
      COUNT(DISTINCT ss."id") AS "staffCount",
      COUNT(DISTINCT t."id") AS "timetableCount"
    FROM "Station" s
    JOIN "Agency" a ON a."id" = s."agencyId"
    LEFT JOIN "StationStaff" ss ON ss."stationId" = s."id"
    LEFT JOIN "Trip" t ON t."stationId" = s."id"
    WHERE s."isManual" = true
    GROUP BY s."id", a."id"
    ORDER BY s."createdAt" DESC
  `;

  return res.json(stations.map((station) => ({
    id: station.id,
    name: station.name,
    city: station.city,
    createdAt: station.createdAt,
    agency: {
      id: station.agencyId,
      name: station.fallbackName,
      agencyName: station.agencyName,
      city: station.agencyCity
    },
    staffCount: Number(station.staffCount),
    timetableCount: Number(station.timetableCount)
  })));
});

router.get("/agencies", async (_req, res) => {
  const data = await prisma.agency.findMany({
    where: { deletedAt: null },
    include: { owner: true },
    orderBy: { createdAt: "desc" }
  });
  return res.json(data);
});

const getCommissionData = async () => {

  const [agencies, gainedFees] = await Promise.all([
    prisma.agency.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        name: true,
        agencyName: true,
        agencyCode: true,
        city: true,
        status: true,
        serviceChargeConfig: {
          select: {
            id: true,
            rate: true,
            isActive: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    }),
    prisma.gainedFee.findMany({
      include: {
        booking: {
          select: {
            bookingRef: true,
            passengerName: true,
            trip: {
              select: {
                route: {
                  select: {
                    origin: true,
                    destination: true
                  }
                }
              }
            }
          }
        },
        agency: {
          select: {
            name: true,
            agencyName: true
          }
        }
      },
      orderBy: { paidAt: "desc" }
    })
  ]);

  const agencySummaries = agencies.map((agency) => {
    const agencyFees = gainedFees.filter((fee) => fee.agencyId === agency.id);
    const paidTickets = agencyFees.length;
    const grossRevenue = agencyFees.reduce((sum, fee) => sum + fee.grossAmount, 0);
    const commissionAmount = agencyFees.reduce((sum, fee) => sum + fee.feeAmount, 0);
    const netRevenue = agencyFees.reduce((sum, fee) => sum + fee.netAmount, 0);
    const rate = agency.serviceChargeConfig?.rate ?? 0;

    return {
      ...agency,
      commissionRate: rate,
      paidTickets,
      grossRevenue,
      commissionAmount,
      netRevenue,
      avgTicketValue: paidTickets ? grossRevenue / paidTickets : 0
    };
  });

  const overview = agencySummaries.reduce(
    (acc, agency) => {
      acc.totalAgencies += 1;
      if (agency.serviceChargeConfig?.rate > 0) acc.configuredAgencies += 1;
      acc.totalGrossRevenue += agency.grossRevenue;
      acc.totalCommissionAmount += agency.commissionAmount;
      acc.totalNetRevenue += agency.netRevenue;
      acc.totalPaidTickets += agency.paidTickets;
      return acc;
    },
    {
      totalAgencies: 0,
      configuredAgencies: 0,
      totalGrossRevenue: 0,
      totalCommissionAmount: 0,
      totalNetRevenue: 0,
      totalPaidTickets: 0
    }
  );

  const recentTickets = gainedFees.slice(0, 12).map((fee) => ({
    id: fee.id,
    paidAt: fee.paidAt,
    bookingRef: fee.booking.bookingRef,
    passengerName: fee.booking.passengerName,
    agencyName: fee.agency.agencyName || fee.agency.name || "Unknown agency",
    route: `${fee.booking.trip.route.origin} - ${fee.booking.trip.route.destination}`,
    amount: fee.grossAmount,
    commissionRate: fee.rate,
    commissionAmount: fee.feeAmount,
    netAmount: fee.netAmount
  }));

  return {
    overview,
    agencies: agencySummaries,
    recentTickets
  };
};

router.get("/commissions", async (_req, res) => {
  const data = await getCommissionData();
  return res.json(data);
});

router.get("/service-charges", async (_req, res) => {
  const data = await getCommissionData();
  return res.json({
    overview: {
      totalAgencies: data.overview.totalAgencies,
      configuredAgencies: data.overview.configuredAgencies
    },
    agencies: data.agencies
  });
});

router.get("/gained-fees", async (_req, res) => {
  const data = await getCommissionData();
  return res.json({
    overview: data.overview,
    agencies: data.agencies,
    recentTickets: data.recentTickets
  });
});

router.patch("/agencies/:agencyId/commission-rate", async (req, res) => {
  const parsed = commissionRateSchema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const agency = await prisma.agency.findFirst({
    where: { id: req.params.agencyId, deletedAt: null }
  });
  if (!agency) {
    return res.status(404).json({ message: "Agency not found." });
  }

  const updated = await prisma.$transaction(async (tx) => {
    return tx.serviceChargeConfig.upsert({
      where: { agencyId: agency.id },
      update: {
        rate: parsed.data.commissionRate,
        isActive: true,
        updatedBy: req.auth?.userId || null
      },
      create: {
        agencyId: agency.id,
        rate: parsed.data.commissionRate,
        isActive: true,
        createdBy: req.auth?.userId || null,
        updatedBy: req.auth?.userId || null
      }
    });
  });

  return res.json(updated);
});

router.get("/routes", async (_req, res) => {
  const routes = await prisma.route.findMany({
    include: { agency: true },
    orderBy: { createdAt: "desc" }
  });
  return res.json(routes);
});

router.get("/buses", async (_req, res) => {
  const buses = await prisma.bus.findMany({
    include: { agency: true },
    orderBy: { createdAt: "desc" }
  });
  return res.json(buses);
});

router.get("/users", async (_req, res) => {
  const users = await prisma.user.findMany({
    include: { agency: true },
    where: { deletedAt: null },
    orderBy: { createdAt: "desc" }
  });
  return res.json(users);
});

router.post("/users", async (req, res) => {
  const parsed = createUserSchema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const { fullName, phone, email, password, role, agencyId } = parsed.data;

  const existingUser = await prisma.user.findFirst({
    where: { OR: [{ phone }, email ? { email } : undefined].filter(Boolean) as any }
  });
  if (existingUser) {
    return res.status(409).json({ message: "User with this phone/email already exists." });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const created = await prisma.$transaction(async (tx) => {
    const needsAgency = roleRequiresAgency(role);
    const agency = needsAgency && agencyId
      ? await tx.agency.findUnique({ where: { id: agencyId } })
      : null;

    if (needsAgency && !agency) {
      throw new Error("AGENCY_REQUIRED");
    }

    if (role === "AGENCY" && agency?.ownerId) {
      throw new Error("AGENCY_OWNER_EXISTS");
    }

    const user = await tx.user.create({
      data: {
        fullName,
        phone,
        email,
        passwordHash,
        role,
        agencyId: needsAgency ? agencyId : null,
        referralCode: await generateUniqueReferralCode(tx),
        createdBy: req.auth?.userId || null
      }
    });

    if (role === "AGENCY" && agencyId) {
      await tx.agency.update({
        where: { id: agencyId },
        data: { ownerId: user.id, updatedBy: req.auth?.userId || null }
      });
    }

    return tx.user.findUnique({
      where: { id: user.id },
      include: { agency: true }
    });
  }).catch((error: Error) => {
    if (error.message === "AGENCY_REQUIRED") {
      return null;
    }
    if (error.message === "AGENCY_OWNER_EXISTS") {
      return "owner-exists" as const;
    }
    throw error;
  });

  if (created === null) {
    return res.status(400).json({ message: "Agency is required for agency and staff users." });
  }
  if (created === "owner-exists") {
    return res.status(409).json({ message: "This agency already has an admin user." });
  }

  return res.status(201).json(created);
});

router.patch("/users/:userId", async (req, res) => {
  const parsed = updateUserSchema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const user = await prisma.user.findFirst({
    where: { id: req.params.userId, deletedAt: null },
    include: { agency: true }
  });
  if (!user) {
    return res.status(404).json({ message: "User not found." });
  }

  const nextRole = parsed.data.role ?? user.role;
  const nextAgencyId = roleRequiresAgency(nextRole) ? (parsed.data.agencyId ?? user.agencyId ?? null) : null;
  const nextEmail =
    parsed.data.email === undefined ? user.email : parsed.data.email?.trim() ? parsed.data.email.trim() : null;

  if (parsed.data.phone || parsed.data.email !== undefined) {
    const duplicate = await prisma.user.findFirst({
      where: {
        id: { not: user.id },
        OR: [
          parsed.data.phone ? { phone: parsed.data.phone } : undefined,
          nextEmail ? { email: nextEmail } : undefined
        ].filter(Boolean) as any
      }
    });
    if (duplicate) {
      return res.status(409).json({ message: "User with this phone/email already exists." });
    }
  }

  let agency = null;
  if (roleRequiresAgency(nextRole)) {
    if (!nextAgencyId) {
      return res.status(400).json({ message: "Agency is required for agency and staff users." });
    }

    agency = await prisma.agency.findFirst({
      where: { id: nextAgencyId, deletedAt: null }
    });
    if (!agency) {
      return res.status(404).json({ message: "Selected agency was not found." });
    }
  }

  if (nextRole === "AGENCY" && agency?.ownerId && agency.ownerId !== user.id) {
      return res.status(409).json({ message: "This agency already has an admin user." });
  }

  const passwordHash = parsed.data.password ? await bcrypt.hash(parsed.data.password, 10) : undefined;

  const updated = await prisma.$transaction(async (tx) => {
    if (user.role === "AGENCY" && (nextRole !== "AGENCY" || nextAgencyId !== user.agencyId)) {
      await tx.agency.updateMany({
        where: { ownerId: user.id },
        data: { ownerId: null, updatedBy: req.auth?.userId || null }
      });
    }

    const result = await tx.user.update({
      where: { id: user.id },
      data: {
        fullName: parsed.data.fullName ?? undefined,
        phone: parsed.data.phone ?? undefined,
        email: nextEmail,
        passwordHash,
        role: nextRole,
        agencyId: nextAgencyId,
        referralCode: user.referralCode ?? (await generateUniqueReferralCode(tx)),
        isActive: parsed.data.isActive ?? undefined,
        updatedBy: req.auth?.userId || null
      },
      include: { agency: true }
    });

    if (nextRole === "AGENCY" && nextAgencyId) {
      await tx.agency.update({
        where: { id: nextAgencyId },
        data: { ownerId: result.id, updatedBy: req.auth?.userId || null }
      });
    }

    return tx.user.findUnique({
      where: { id: result.id },
      include: { agency: true }
    });
  });

  return res.json(updated);
});

router.delete("/users/:userId", async (req, res) => {
  const user = await prisma.user.findFirst({
    where: { id: req.params.userId, deletedAt: null }
  });
  if (!user) {
    return res.status(404).json({ message: "User not found." });
  }

  if (user.role === "ADMIN" && user.id === req.auth?.userId) {
    return res.status(409).json({ message: "You cannot delete the currently signed-in admin." });
  }

  await prisma.$transaction(async (tx) => {
    if (user.role === "AGENCY") {
      await tx.agency.updateMany({
        where: { ownerId: user.id },
        data: { ownerId: null, updatedBy: req.auth?.userId || null }
      });
    }

    await tx.user.update({
      where: { id: user.id },
      data: {
        deletedAt: new Date(),
        deletedBy: req.auth?.userId || null,
        updatedBy: req.auth?.userId || null,
        isActive: false
      }
    });
  });

  return res.status(204).send();
});

router.post("/agencies", async (req, res) => {
  const parsed = createAgencySchema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const {
    agencyName,
    agencyCode,
    tin,
    licenseNumber,
    registrationNumber,
    phone,
    email,
    website,
    country,
    province,
    district,
    city,
    address,
    fleetSize,
    busTypes,
    seatCapacity,
    bankName,
    bankAccount,
    momoNumber,
    commissionRate,
    status
  } = parsed.data;

  const existingAgency = await prisma.agency.findFirst({
    where: {
      OR: [
        { name: agencyName },
        { agencyCode },
        { tin },
        { licenseNumber },
        { registrationNumber },
        { phone },
        { email },
        { bankAccount },
        { momoNumber }
      ]
    }
  });

  if (existingAgency) {
    return res.status(409).json({ message: "Agency with one of these identifiers already exists" });
  }

  const created = await prisma.agency.create({
    data: {
      name: agencyName,
      agencyName,
      agencyCode,
      tin,
      licenseNumber,
      registrationNumber,
      phone,
      email,
      website: website || null,
      country,
      province,
      district,
      city,
      address,
      fleetSize: typeof fleetSize === "number" ? fleetSize : null,
      busTypes: busTypes || null,
      seatCapacity: typeof seatCapacity === "number" ? seatCapacity : null,
      bankName,
      bankAccount,
      momoNumber,
      commissionRate: null,
      status,
      createdBy: req.auth?.userId || null,
      updatedBy: req.auth?.userId || null,
      serviceChargeConfig:
        typeof commissionRate === "number"
          ? {
              create: {
                rate: commissionRate,
                isActive: true,
                createdBy: req.auth?.userId || null,
                updatedBy: req.auth?.userId || null
              }
            }
          : undefined
    },
    include: { owner: true }
  });

  return res.status(201).json(created);
});

router.get("/trips", async (_req, res) => {
  const trips = await prisma.trip.findMany({
    include: { route: true, bus: true, agency: true },
    orderBy: { departureAt: "desc" }
  });
  return res.json(trips);
});

router.post("/trips", async (req, res) => {
  const parsed = tripSchema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const agency = await prisma.agency.findFirst({
    where: { id: parsed.data.agencyId, deletedAt: null }
  });
  if (!agency) {
    return res.status(404).json({ message: "Agency not found." });
  }

  const route = await prisma.route.findFirst({
    where: { id: parsed.data.routeId, agencyId: agency.id, status: "ACTIVE" }
  });
  if (!route) {
    return res.status(404).json({ message: "Active route not found for this agency." });
  }

  const bus = await prisma.bus.findFirst({
    where: { id: parsed.data.busId, agencyId: agency.id }
  });
  if (!bus) {
    return res.status(404).json({ message: "Bus not found for this agency." });
  }

  const seatCapacity = parsed.data.seatCapacity ?? bus.capacity;
  const price = parsed.data.price ?? route.basePrice;

  const trip = await prisma.trip.create({
    data: {
      agencyId: agency.id,
      routeId: route.id,
      busId: bus.id,
      departureAt: new Date(parsed.data.departureAt),
      arrivalAt: new Date(parsed.data.arrivalAt),
      seatCapacity,
      price,
      status: parsed.data.status
    }
  });

  const seats = Array.from({ length: seatCapacity }).map((_, i) => ({
    tripId: trip.id,
    seatNumber: `S${String(i + 1).padStart(2, "0")}`
  }));
  await prisma.seat.createMany({ data: seats });

  const fullTrip = await prisma.trip.findUnique({
    where: { id: trip.id },
    include: { route: true, bus: true, agency: true }
  });

  return res.status(201).json(fullTrip);
});

router.patch("/trips/:tripId", async (req, res) => {
  const parsed = tripUpdateSchema.safeParse(req.body);
  if (parsed.success === false) {
    return res.status(400).json(parsed.error.flatten());
  }

  const trip = await prisma.trip.findUnique({
    where: { id: req.params.tripId },
    include: { bus: true }
  });
  if (!trip) {
    return res.status(404).json({ message: "Trip not found." });
  }

  const nextAgencyId = parsed.data.agencyId ?? trip.agencyId;
  const nextRouteId = parsed.data.routeId ?? trip.routeId;
  const nextBusId = parsed.data.busId ?? trip.busId;

  const agency = await prisma.agency.findFirst({
    where: { id: nextAgencyId, deletedAt: null }
  });
  if (!agency) {
    return res.status(404).json({ message: "Agency not found." });
  }

  const route = await prisma.route.findFirst({
    where: { id: nextRouteId, agencyId: agency.id }
  });
  if (!route) {
    return res.status(404).json({ message: "Route not found for this agency." });
  }

  const bus = await prisma.bus.findFirst({
    where: { id: nextBusId, agencyId: agency.id }
  });
  if (!bus) {
    return res.status(404).json({ message: "Bus not found for this agency." });
  }

  const bookingsCount = await prisma.booking.count({ where: { tripId: trip.id } });
  const nextSeatCapacity = parsed.data.seatCapacity ?? trip.seatCapacity;
  if (nextSeatCapacity < bookingsCount) {
    return res.status(409).json({ message: "Seat capacity cannot be less than the number of bookings." });
  }

  const result = await prisma.$transaction(async (tx) => {
    const updatedTrip = await tx.trip.update({
      where: { id: trip.id },
      data: {
        agencyId: agency.id,
        routeId: route.id,
        busId: bus.id,
        departureAt: parsed.data.departureAt ? new Date(parsed.data.departureAt) : undefined,
        arrivalAt: parsed.data.arrivalAt ? new Date(parsed.data.arrivalAt) : undefined,
        price: parsed.data.price ?? undefined,
        seatCapacity: nextSeatCapacity,
        status: parsed.data.status ?? undefined
      }
    });

    if (nextSeatCapacity !== trip.seatCapacity) {
      const existingSeats = await tx.seat.findMany({
        where: { tripId: trip.id },
        orderBy: { seatNumber: "asc" }
      });

      if (nextSeatCapacity > existingSeats.length) {
        const extraSeats = Array.from({ length: nextSeatCapacity - existingSeats.length }).map((_, index) => ({
          tripId: trip.id,
          seatNumber: `S${String(existingSeats.length + index + 1).padStart(2, "0")}`
        }));
        await tx.seat.createMany({ data: extraSeats });
      } else if (nextSeatCapacity < existingSeats.length) {
        const removableSeats = existingSeats
          .slice(nextSeatCapacity)
          .filter((seat) => !seat.isBooked)
          .map((seat) => seat.id);

        const seatsToRemove = existingSeats.length - nextSeatCapacity;
        if (removableSeats.length < seatsToRemove) {
          throw new Error("SEAT_CAPACITY_REDUCTION_BLOCKED");
        }

        await tx.seat.deleteMany({
          where: { id: { in: removableSeats.slice(0, seatsToRemove) } }
        });
      }
    }

    return tx.trip.findUnique({
      where: { id: updatedTrip.id },
      include: { route: true, bus: true, agency: true }
    });
  }).catch((error: Error) => {
    if (error.message === "SEAT_CAPACITY_REDUCTION_BLOCKED") {
      return "seat-capacity-reduction-blocked" as const;
    }
    throw error;
  });

  if (result === "seat-capacity-reduction-blocked") {
    return res.status(409).json({ message: "Cannot reduce seat capacity while booked seats exist in the removed range." });
  }

  return res.json(result);
});

router.delete("/trips/:tripId", async (req, res) => {
  const trip = await prisma.trip.findUnique({
    where: { id: req.params.tripId }
  });
  if (!trip) {
    return res.status(404).json({ message: "Trip not found." });
  }

  const bookingsCount = await prisma.booking.count({ where: { tripId: trip.id } });
  if (bookingsCount > 0) {
    return res.status(409).json({ message: "Cannot delete trip with existing bookings." });
  }

  await prisma.trip.delete({
    where: { id: trip.id }
  });

  return res.status(204).send();
});

router.patch("/agencies/:agencyId/suspend", async (req, res) => {
  const updated = await prisma.agency.updateMany({
    where: { id: req.params.agencyId, deletedAt: null },
    data: { status: "SUSPENDED", updatedBy: req.auth?.userId || null }
  });

  if (updated.count === 0) {
    return res.status(404).json({ message: "Agency not found." });
  }

  const agency = await prisma.agency.findUnique({
    where: { id: req.params.agencyId },
    include: { owner: true }
  });

  return res.json(agency);
});

router.patch("/agencies/:agencyId/unsuspend", async (req, res) => {
  const updated = await prisma.agency.updateMany({
    where: { id: req.params.agencyId, deletedAt: null },
    data: { status: "APPROVED", updatedBy: req.auth?.userId || null }
  });

  if (updated.count === 0) {
    return res.status(404).json({ message: "Agency not found." });
  }

  const agency = await prisma.agency.findUnique({
    where: { id: req.params.agencyId },
    include: { owner: true }
  });

  return res.json(agency);
});

router.delete("/agencies/:agencyId", async (req, res) => {
  const agencyId = req.params.agencyId;

  const agency = await prisma.agency.findFirst({
    where: { id: agencyId, deletedAt: null }
  });

  if (!agency) {
    return res.status(404).json({ message: "Agency not found." });
  }

  await prisma.agency.delete({
    where: { id: agencyId }
  });

  return res.status(204).send();
});

router.get("/monitoring", async (_req, res) => {
  const recentBookings = await prisma.booking.findMany({
    include: { trip: { include: { route: true } }, payment: true },
    orderBy: { createdAt: "desc" },
    take: 20
  });

  return res.json({
    recentBookings,
    systemStatus: "HEALTHY"
  });
});

export default router;





