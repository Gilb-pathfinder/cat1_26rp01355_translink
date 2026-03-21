import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Stat } from "@/components/ui/Stat";
import { api } from "@/services/api";

type DatePreset = "Today" | "Yesterday" | "Last 7 days" | "This month" | "Last month" | "Custom range";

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

type RouteRow = {
  id: string;
  origin: string;
  destination: string;
  basePrice: number;
  status?: string;
};

const datePresets: DatePreset[] = ["Today", "Yesterday", "Last 7 days", "This month", "Last month", "Custom range"];

const toInputDate = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getPresetValues = (preset: Exclude<DatePreset, "Custom range">) => {
  const now = new Date();
  if (preset === "Today") {
    const today = toInputDate(now);
    return { from: today, to: today };
  }
  if (preset === "Yesterday") {
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const day = toInputDate(yesterday);
    return { from: day, to: day };
  }
  if (preset === "Last 7 days") {
    const start = new Date(now);
    start.setDate(now.getDate() - 6);
    return { from: toInputDate(start), to: toInputDate(now) };
  }
  if (preset === "This month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { from: toInputDate(start), to: toInputDate(now) };
  }
  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const end = new Date(now.getFullYear(), now.getMonth(), 0);
  return { from: toInputDate(start), to: toInputDate(end) };
};

const startOfDay = (value: string) => new Date(`${value}T00:00:00`);
const endOfDay = (value: string) => new Date(`${value}T23:59:59.999`);
const money = (value: number) => `RWF ${Math.round(value).toLocaleString()}`;

export default function AgencyDashboardPage() {
  const defaultRange = getPresetValues("This month");
  const [selectedPreset, setSelectedPreset] = useState<DatePreset>("This month");
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [routes, setRoutes] = useState<RouteRow[]>([]);
  const [schedules, setSchedules] = useState<ScheduleRow[]>([]);
  const [passengers, setPassengers] = useState<PassengerRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      setIsLoading(true);
      setError("");
      try {
        const [statsRes, routesRes, schedulesRes, passengersRes] = await Promise.all([
          api.get<DashboardStats>("/agency/dashboard"),
          api.get<RouteRow[]>("/agency/routes"),
          api.get<ScheduleRow[]>("/agency/schedules"),
          api.get<PassengerRow[]>("/agency/passengers")
        ]);
        setStats(statsRes.data);
        setRoutes(routesRes.data);
        setSchedules(schedulesRes.data);
        setPassengers(passengersRes.data);
      } catch (err: any) {
        setError(err?.response?.data?.message || "Failed to load agency dashboard.");
      } finally {
        setIsLoading(false);
      }
    };

    void loadDashboard();
  }, []);

  const activeFrom = fromDate ? startOfDay(fromDate) : null;
  const activeTo = toDate ? endOfDay(toDate) : null;

  const filteredSchedules = useMemo(() => {
    if (!activeFrom || !activeTo) return schedules;
    return schedules.filter((schedule) => {
      const departureAt = new Date(schedule.departureAt);
      return departureAt >= activeFrom && departureAt <= activeTo;
    });
  }, [activeFrom, activeTo, schedules]);

  const filteredPassengers = useMemo(() => {
    if (!activeFrom || !activeTo) return passengers;
    return passengers.filter((passenger) => {
      const departureAt = new Date(passenger.departureAt);
      return departureAt >= activeFrom && departureAt <= activeTo;
    });
  }, [activeFrom, activeTo, passengers]);

  const summary = useMemo(() => {
    const activeRoutes = routes.filter((route) => route.status !== "INACTIVE").length;
    const boarded = filteredPassengers.filter((row) => row.status === "USED").length;
    const paid = filteredPassengers.filter((row) => row.status === "PAID" || row.status === "USED").length;
    const revenue = filteredSchedules.reduce((sum, schedule) => {
      const route = `${schedule.route.origin} - ${schedule.route.destination}`;
      const booked = filteredPassengers.filter((p) => p.route === route && new Date(p.departureAt).getTime() === new Date(schedule.departureAt).getTime() && (p.status === "PAID" || p.status === "USED")).length;
      return sum + booked * schedule.price;
    }, 0);
    return { activeRoutes, boarded, paid, revenue };
  }, [filteredPassengers, filteredSchedules, routes]);

  const recentSchedules = useMemo(
    () => [...filteredSchedules].sort((a, b) => new Date(b.departureAt).getTime() - new Date(a.departureAt).getTime()).slice(0, 6),
    [filteredSchedules]
  );

  const recentPassengers = useMemo(
    () => [...filteredPassengers].sort((a, b) => new Date(b.departureAt).getTime() - new Date(a.departureAt).getTime()).slice(0, 6),
    [filteredPassengers]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">Agency Dashboard</h2>
          <p className="text-sm text-[var(--muted)]">Live route, schedule, passenger, and revenue overview for your agency.</p>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-row sm:items-center">
          <select value={selectedPreset} onChange={(e) => {
            const preset = e.target.value as DatePreset;
            setSelectedPreset(preset);
            if (preset === "Custom range") return;
            const nextRange = getPresetValues(preset);
            setFromDate(nextRange.from);
            setToDate(nextRange.to);
          }} className="rounded-md border border-[#d7e3db] bg-white px-3 py-2 text-sm text-slate-700 outline-none">
            {datePresets.map((preset) => <option key={preset} value={preset}>{preset}</option>)}
          </select>
          <input type="date" value={fromDate} onChange={(e) => { setSelectedPreset("Custom range"); setFromDate(e.target.value); }} className="rounded-md border border-[#d7e3db] bg-white px-3 py-2 text-sm text-slate-700 outline-none" />
          <input type="date" value={toDate} min={fromDate} onChange={(e) => { setSelectedPreset("Custom range"); setToDate(e.target.value); }} className="rounded-md border border-[#d7e3db] bg-white px-3 py-2 text-sm text-slate-700 outline-none" />
        </div>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="grid grid-cols-4 gap-3">
        <Stat label="Active Routes" value={isLoading ? "..." : String(summary.activeRoutes)} compact className="min-w-0" />
        <Stat label="Trips in Range" value={isLoading ? "..." : String(filteredSchedules.length)} compact className="min-w-0" />
        <Stat label="Boarded / Paid" value={isLoading ? "..." : `${summary.boarded} / ${summary.paid}`} compact className="min-w-0" />
        <Stat label="Revenue in Range" value={isLoading ? "..." : money(summary.revenue || stats?.totalRevenue || 0)} compact className="min-w-0 break-words" />
      </div>

      <div className="grid gap-3 xl:grid-cols-[1.15fr_0.85fr]">
        <Card>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold">Operational Summary</h3>
            <span className="text-sm text-[var(--muted)]">{filteredSchedules.length} schedules</span>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-2 py-2">Metric</th>
                  <th className="px-2 py-2">Value</th>
                  <th className="px-2 py-2">Notes</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-[#ecf3ef]"><td className="px-2 py-2 font-medium text-slate-800">Agency Routes</td><td className="px-2 py-2">{stats?.routes || 0}</td><td className="px-2 py-2 text-slate-600">{summary.activeRoutes} currently active</td></tr>
                <tr className="border-t border-[#ecf3ef]"><td className="px-2 py-2 font-medium text-slate-800">Agency Buses</td><td className="px-2 py-2">{stats?.activeBuses || 0}</td><td className="px-2 py-2 text-slate-600">Live fleet count from backend</td></tr>
                <tr className="border-t border-[#ecf3ef]"><td className="px-2 py-2 font-medium text-slate-800">Total Trips</td><td className="px-2 py-2">{stats?.totalTrips || 0}</td><td className="px-2 py-2 text-slate-600">{filteredSchedules.length} in selected range</td></tr>
                <tr className="border-t border-[#ecf3ef]"><td className="px-2 py-2 font-medium text-slate-800">Occupancy Rate</td><td className="px-2 py-2">{(stats?.occupancyRate || 0).toFixed(1)}%</td><td className="px-2 py-2 text-slate-600">Agency dashboard baseline</td></tr>
                <tr className="border-t border-[#ecf3ef]"><td className="px-2 py-2 font-medium text-slate-800">Passengers</td><td className="px-2 py-2">{filteredPassengers.length}</td><td className="px-2 py-2 text-slate-600">Paid and boarded manifest entries</td></tr>
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <h3 className="text-lg font-bold">Recent Passengers</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-2 py-2">Passenger</th>
                  <th className="px-2 py-2">Route</th>
                  <th className="px-2 py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentPassengers.map((passenger) => (
                  <tr key={passenger.bookingId} className="border-t border-[#ecf3ef]">
                    <td className="px-2 py-2"><p className="font-medium text-slate-800">{passenger.passengerName}</p><p className="text-xs text-slate-500">{passenger.seatNumber}</p></td>
                    <td className="px-2 py-2 text-slate-600">{passenger.route}</td>
                    <td className="px-2 py-2"><span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{passenger.status}</span></td>
                  </tr>
                ))}
                {!isLoading && recentPassengers.length === 0 && <tr><td colSpan={3} className="px-2 py-4 text-center text-[var(--muted)]">No passengers found for this range.</td></tr>}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">Recent Schedules</h3>
          <span className="text-sm text-[var(--muted)]">{recentSchedules.length} shown</span>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
              <tr>
                <th className="px-2 py-2">Route</th>
                <th className="px-2 py-2">Bus</th>
                <th className="px-2 py-2">Departure</th>
                <th className="px-2 py-2">Price</th>
                <th className="px-2 py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {recentSchedules.map((schedule) => (
                <tr key={schedule.id} className="border-t border-[#ecf3ef]">
                  <td className="px-2 py-2 font-medium text-slate-800">{schedule.route.origin} - {schedule.route.destination}</td>
                  <td className="px-2 py-2 text-slate-600">{schedule.bus.plateNumber} ({schedule.bus.model})</td>
                  <td className="px-2 py-2 text-slate-600">{new Date(schedule.departureAt).toLocaleString()}</td>
                  <td className="px-2 py-2 text-slate-600">{money(schedule.price)}</td>
                  <td className="px-2 py-2"><span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{schedule.status}</span></td>
                </tr>
              ))}
              {!isLoading && recentSchedules.length === 0 && <tr><td colSpan={5} className="px-2 py-4 text-center text-[var(--muted)]">No schedules found for this range.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}




