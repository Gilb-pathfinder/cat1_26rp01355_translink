import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";

type DashboardStats = {
  totalTrips: number;
  activeBuses: number;
  routes: number;
  totalRevenue: number;
  occupancyRate: number;
};

type ScheduleRow = {
  id: string;
  departureAt: string;
  arrivalAt: string;
  price: number;
  seatCapacity: number;
  status: string;
  route: { origin: string; destination: string };
  bus: { plateNumber: string; model: string };
};

type PassengerRow = {
  bookingId: string;
  bookingRef: string;
  passengerName: string;
  passengerPhone: string;
  passengerEmail?: string | null;
  status: string;
  seatNumber: string;
  route: string;
  departureAt: string;
  createdAt: string;
};

type PeriodFilter = "TODAY" | "LAST_7_DAYS" | "THIS_MONTH" | "ALL_TIME";

type ScheduleReport = {
  id: string;
  route: string;
  departureAt: string;
  status: string;
  busLabel: string;
  seatCapacity: number;
  bookedSeats: number;
  boardedSeats: number;
  occupancyRate: number;
  revenue: number;
};

const periodOptions: { value: PeriodFilter; label: string }[] = [
  { value: "TODAY", label: "Today" },
  { value: "LAST_7_DAYS", label: "Last 7 days" },
  { value: "THIS_MONTH", label: "This month" },
  { value: "ALL_TIME", label: "All time" }
];

const money = (value: number) => `RWF ${Math.round(value).toLocaleString()}`;
const routeKey = (route: string, departureAt: string) => `${route}__${new Date(departureAt).toISOString()}`;

const isWithinPeriod = (value: string, period: PeriodFilter) => {
  if (period === "ALL_TIME") return true;

  const date = new Date(value);
  const now = new Date();

  if (period === "TODAY") {
    return (
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth() &&
      date.getDate() === now.getDate()
    );
  }

  if (period === "LAST_7_DAYS") {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - 6);
    return date >= start && date <= now;
  }

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  return date >= monthStart && date <= now;
};

export default function AgencyReportsPage() {
  const [period, setPeriod] = useState<PeriodFilter>("LAST_7_DAYS");
  const [dashboard, setDashboard] = useState<DashboardStats | null>(null);
  const [schedules, setSchedules] = useState<ScheduleRow[]>([]);
  const [passengers, setPassengers] = useState<PassengerRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadReports = async (showLoader = true) => {
    if (showLoader) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }

    setError("");
    try {
      const [dashboardRes, schedulesRes, passengersRes] = await Promise.all([
        api.get<DashboardStats>("/agency/dashboard"),
        api.get<ScheduleRow[]>("/agency/schedules"),
        api.get<PassengerRow[]>("/agency/passengers")
      ]);

      setDashboard(dashboardRes.data);
      setSchedules(schedulesRes.data);
      setPassengers(passengersRes.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load reports data.");
    } finally {
      if (showLoader) {
        setIsLoading(false);
      } else {
        setIsRefreshing(false);
      }
    }
  };

  useEffect(() => {
    void loadReports(true);
  }, []);

  const reportData = useMemo(() => {
    const filteredSchedules = schedules.filter((schedule) => isWithinPeriod(schedule.departureAt, period));
    const filteredPassengers = passengers.filter((passenger) => isWithinPeriod(passenger.departureAt, period));

    const paidStatuses = new Set(["PAID", "USED"]);
    const passengerCounts = new Map<string, number>();
    const boardedCounts = new Map<string, number>();

    filteredPassengers.forEach((passenger) => {
      const key = routeKey(passenger.route, passenger.departureAt);
      if (paidStatuses.has(passenger.status)) {
        passengerCounts.set(key, (passengerCounts.get(key) || 0) + 1);
      }
      if (passenger.status === "USED") {
        boardedCounts.set(key, (boardedCounts.get(key) || 0) + 1);
      }
    });

    const scheduleReports: ScheduleReport[] = filteredSchedules
      .map((schedule) => {
        const route = `${schedule.route.origin} - ${schedule.route.destination}`;
        const key = routeKey(route, schedule.departureAt);
        const bookedSeats = passengerCounts.get(key) || 0;
        const boardedSeats = boardedCounts.get(key) || 0;
        const occupancyRate = schedule.seatCapacity > 0 ? (bookedSeats / schedule.seatCapacity) * 100 : 0;
        const revenue = bookedSeats * schedule.price;

        return {
          id: schedule.id,
          route,
          departureAt: schedule.departureAt,
          status: schedule.status,
          busLabel: `${schedule.bus.plateNumber} (${schedule.bus.model})`,
          seatCapacity: schedule.seatCapacity,
          bookedSeats,
          boardedSeats,
          occupancyRate,
          revenue
        };
      })
      .sort((a, b) => new Date(b.departureAt).getTime() - new Date(a.departureAt).getTime());

    const totalRevenue = scheduleReports.reduce((sum, item) => sum + item.revenue, 0);
    const totalBookedSeats = scheduleReports.reduce((sum, item) => sum + item.bookedSeats, 0);
    const totalBoardedSeats = scheduleReports.reduce((sum, item) => sum + item.boardedSeats, 0);
    const totalCapacity = scheduleReports.reduce((sum, item) => sum + item.seatCapacity, 0);
    const averageOccupancy = totalCapacity > 0 ? (totalBookedSeats / totalCapacity) * 100 : 0;

    const routePerformance = Array.from(
      scheduleReports.reduce((map, item) => {
        const current = map.get(item.route) || {
          route: item.route,
          trips: 0,
          revenue: 0,
          bookedSeats: 0,
          capacity: 0
        };

        current.trips += 1;
        current.revenue += item.revenue;
        current.bookedSeats += item.bookedSeats;
        current.capacity += item.seatCapacity;
        map.set(item.route, current);
        return map;
      }, new Map<string, { route: string; trips: number; revenue: number; bookedSeats: number; capacity: number }>()).values()
    )
      .map((item) => ({
        ...item,
        occupancyRate: item.capacity > 0 ? (item.bookedSeats / item.capacity) * 100 : 0
      }))
      .sort((a, b) => b.revenue - a.revenue);

    const dailyRevenue = Array.from(
      scheduleReports.reduce((map, item) => {
        const day = new Date(item.departureAt).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short"
        });
        const current = map.get(day) || { day, revenue: 0, bookings: 0 };
        current.revenue += item.revenue;
        current.bookings += item.bookedSeats;
        map.set(day, current);
        return map;
      }, new Map<string, { day: string; revenue: number; bookings: number }>()).values()
    );

    const statusBreakdown = Array.from(
      scheduleReports.reduce((map, item) => {
        map.set(item.status, (map.get(item.status) || 0) + 1);
        return map;
      }, new Map<string, number>())
    );

    return {
      filteredSchedules,
      filteredPassengers,
      scheduleReports,
      totalRevenue,
      totalBookedSeats,
      totalBoardedSeats,
      averageOccupancy,
      routePerformance,
      dailyRevenue,
      statusBreakdown
    };
  }, [passengers, period, schedules]);

  const topTrips = reportData.scheduleReports.slice(0, 6);
  const topRoutes = reportData.routePerformance.slice(0, 5);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">Agency Reports</h2>
          <p className="text-sm text-[var(--muted)]">Revenue, occupancy, route performance, and trip activity for your agency.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            className="rounded-lg border border-[#d7e3db] bg-white px-3 py-2 text-sm"
            value={period}
            onChange={(e) => setPeriod(e.target.value as PeriodFilter)}
          >
            {periodOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <Button type="button" variant="outline" onClick={() => void loadReports(false)} disabled={isRefreshing}>
            {isRefreshing ? "Refreshing..." : "Refresh"}
          </Button>
        </div>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Gross Revenue</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{money(reportData.totalRevenue)}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">Overall agency total: {money(dashboard?.totalRevenue || 0)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Booked Seats</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{reportData.totalBookedSeats}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">Boarded: {reportData.totalBoardedSeats}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Average Occupancy</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{reportData.averageOccupancy.toFixed(1)}%</p>
          <p className="mt-1 text-xs text-[var(--muted)]">Agency dashboard baseline: {(dashboard?.occupancyRate || 0).toFixed(1)}%</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Trips In Period</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{reportData.filteredSchedules.length}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">Routes: {dashboard?.routes || 0} | Active buses: {dashboard?.activeBuses || 0}</p>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold">Trip Performance</h3>
              <p className="text-sm text-[var(--muted)]">Each scheduled trip with occupancy and revenue.</p>
            </div>
            <span className="text-sm text-[var(--muted)]">{topTrips.length} recent</span>
          </div>

          {isLoading ? (
            <p className="mt-3 text-sm text-[var(--muted)]">Loading report data...</p>
          ) : topTrips.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--muted)]">No trips found for the selected period.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                  <tr>
                    <th className="px-2 py-2">Route</th>
                    <th className="px-2 py-2">Departure</th>
                    <th className="px-2 py-2">Bus</th>
                    <th className="px-2 py-2">Bookings</th>
                    <th className="px-2 py-2">Occupancy</th>
                    <th className="px-2 py-2">Revenue</th>
                    <th className="px-2 py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {topTrips.map((trip) => (
                    <tr key={trip.id} className="border-t border-[#ecf3ef]">
                      <td className="px-2 py-2 font-semibold text-slate-800">{trip.route}</td>
                      <td className="px-2 py-2 text-xs">{new Date(trip.departureAt).toLocaleString()}</td>
                      <td className="px-2 py-2">{trip.busLabel}</td>
                      <td className="px-2 py-2">{trip.bookedSeats} / {trip.seatCapacity}</td>
                      <td className="px-2 py-2">{trip.occupancyRate.toFixed(1)}%</td>
                      <td className="px-2 py-2 font-semibold text-slate-800">{money(trip.revenue)}</td>
                      <td className="px-2 py-2">
                        <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{trip.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card>
          <h3 className="text-lg font-bold">Schedule Status Mix</h3>
          <div className="mt-3 space-y-2">
            {isLoading ? (
              <p className="text-sm text-[var(--muted)]">Loading status breakdown...</p>
            ) : reportData.statusBreakdown.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">No status data for this period.</p>
            ) : (
              reportData.statusBreakdown.map(([status, count]) => (
                <div key={status} className="flex items-center justify-between rounded-xl border border-[#e5ece8] bg-[#f8fbf9] px-3 py-2">
                  <span className="text-sm font-medium text-slate-700">{status}</span>
                  <span className="text-sm font-bold text-slate-900">{count}</span>
                </div>
              ))
            )}
          </div>

          <div className="mt-5 rounded-2xl border border-[#e5ece8] bg-[#f8fbf9] p-4">
            <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Passenger Activity</p>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">{reportData.filteredPassengers.length}</p>
            <p className="mt-1 text-sm text-[var(--muted)]">Bookings linked to trips in the selected period.</p>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold">Top Routes</h3>
              <p className="text-sm text-[var(--muted)]">Highest earning routes for the selected period.</p>
            </div>
          </div>

          {isLoading ? (
            <p className="mt-3 text-sm text-[var(--muted)]">Loading route performance...</p>
          ) : topRoutes.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--muted)]">No route performance data available.</p>
          ) : (
            <div className="mt-3 space-y-3">
              {topRoutes.map((route) => (
                <div key={route.route} className="rounded-xl border border-[#e5ece8] bg-[#f8fbf9] px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold text-slate-900">{route.route}</p>
                    <p className="text-sm font-bold text-slate-900">{money(route.revenue)}</p>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-[var(--muted)]">
                    <span>{route.trips} trips</span>
                    <span>{route.bookedSeats} seats booked</span>
                    <span>{route.occupancyRate.toFixed(1)}% occupancy</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold">Daily Revenue Trend</h3>
              <p className="text-sm text-[var(--muted)]">Grouped by trip departure day.</p>
            </div>
          </div>

          {isLoading ? (
            <p className="mt-3 text-sm text-[var(--muted)]">Loading trend data...</p>
          ) : reportData.dailyRevenue.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--muted)]">No revenue trend data for this period.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {reportData.dailyRevenue.map((day) => (
                <div key={day.day} className="flex items-center justify-between rounded-xl border border-[#e5ece8] bg-white px-4 py-3">
                  <div>
                    <p className="font-semibold text-slate-900">{day.day}</p>
                    <p className="text-xs text-[var(--muted)]">{day.bookings} bookings</p>
                  </div>
                  <p className="text-sm font-bold text-slate-900">{money(day.revenue)}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}




