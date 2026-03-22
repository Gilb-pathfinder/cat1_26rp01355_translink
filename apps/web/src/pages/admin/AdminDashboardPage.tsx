import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Stat } from "@/components/ui/Stat";
import { api } from "@/services/api";
import { useAuth } from "@/context/AuthProvider";

type AdminDashboardStats = {
  users: number;
  agencies: number;
  trips: number;
  bookings: number;
  revenue: number;
};

type UserRole = "PASSENGER" | "AGENCY" | "STAFF" | "ADMIN";

type UserRow = {
  id: string;
  fullName: string;
  phone: string;
  email?: string | null;
  role: UserRole;
  isActive?: boolean;
  createdAt: string;
  agency?: { id: string; agencyName?: string | null; name: string } | null;
};

type AgencyRow = {
  id: string;
  agencyName?: string | null;
  name: string;
  city?: string | null;
  phone?: string | null;
  status: "PENDING" | "APPROVED" | "SUSPENDED";
  createdAt: string;
};

type TripRow = {
  id: string;
  departureAt: string;
  arrivalAt: string;
  price: number;
  seatCapacity: number;
  status: string;
  agency: { id: string; agencyName?: string | null; name: string };
  route: { id: string; origin: string; destination: string };
  bus: { id: string; plateNumber: string; model: string; capacity: number };
};

const datePresets = ["Today", "Yesterday", "Last 7 days", "This month", "Last month", "Custom range"] as const;
type DatePreset = (typeof datePresets)[number];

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

const money = (value: number) =>
  new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency: "RWF",
    maximumFractionDigits: 0
  }).format(value || 0);

const shortDate = (value: string) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric"
  }).format(new Date(value));

const shortDateTime = (value: string) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));

const isToday = (value: string) => {
  const date = new Date(value);
  const now = new Date();
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
};

const statusTone = (status: string) => {
  if (["APPROVED", "CONFIRMED", "COMPLETED", "SUCCESS", "ACTIVE", "SCHEDULED"].includes(status)) {
    return "bg-emerald-100 text-emerald-700";
  }
  if (["PENDING", "DELAYED"].includes(status)) {
    return "bg-amber-100 text-amber-700";
  }
  return "bg-slate-100 text-slate-700";
};

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const defaultRange = getPresetValues("This month");
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [agencies, setAgencies] = useState<AgencyRow[]>([]);
  const [trips, setTrips] = useState<TripRow[]>([]);
  const [selectedPreset, setSelectedPreset] = useState<DatePreset>("This month");
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      setIsLoading(true);
      setError("");
      try {
        const [statsRes, usersRes, agenciesRes, tripsRes] = await Promise.all([
          api.get<AdminDashboardStats>("/admin/dashboard"),
          api.get<UserRow[]>("/admin/users"),
          api.get<AgencyRow[]>("/admin/agencies"),
          api.get<TripRow[]>("/admin/trips")
        ]);

        setStats(statsRes.data);
        setUsers(usersRes.data);
        setAgencies(agenciesRes.data);
        setTrips(tripsRes.data);
      } catch (err: any) {
        setError(err?.response?.data?.message || "Failed to load admin dashboard.");
      } finally {
        setIsLoading(false);
      }
    };

    void loadDashboard();
  }, []);

  const activeFrom = fromDate ? startOfDay(fromDate) : null;
  const activeTo = toDate ? endOfDay(toDate) : null;

  const filteredUsers = useMemo(() => {
    if (!activeFrom || !activeTo) return users;
    return users.filter((user) => {
      const createdAt = new Date(user.createdAt);
      return createdAt >= activeFrom && createdAt <= activeTo;
    });
  }, [activeFrom, activeTo, users]);

  const filteredAgencies = useMemo(() => {
    if (!activeFrom || !activeTo) return agencies;
    return agencies.filter((agency) => {
      const createdAt = new Date(agency.createdAt);
      return createdAt >= activeFrom && createdAt <= activeTo;
    });
  }, [activeFrom, activeTo, agencies]);

  const filteredTrips = useMemo(() => {
    if (!activeFrom || !activeTo) return trips;
    return trips.filter((trip) => {
      const departureAt = new Date(trip.departureAt);
      return departureAt >= activeFrom && departureAt <= activeTo;
    });
  }, [activeFrom, activeTo, trips]);

  const overview = useMemo(() => {
    const approvedAgencies = filteredAgencies.filter((agency) => agency.status === "APPROVED").length;
    const passengerUsers = filteredUsers.filter((user) => user.role === "PASSENGER" && user.isActive !== false).length;
    const systemUsers = filteredUsers.filter((user) => user.role !== "PASSENGER" && user.isActive !== false).length;
    const todayTrips = filteredTrips.filter((trip) => isToday(trip.departureAt)).length;
    const pendingAgencies = filteredAgencies.filter((agency) => agency.status === "PENDING").length;

    return {
      passengerUsers,
      systemUsers,
      approvedAgencies,
      todayTrips,
      pendingAgencies
    };
  }, [filteredAgencies, filteredTrips, filteredUsers]);

  const recentTrips = useMemo(
    () => [...filteredTrips].sort((a, b) => new Date(b.departureAt).getTime() - new Date(a.departureAt).getTime()).slice(0, 6),
    [filteredTrips]
  );

  const recentAgencies = useMemo(
    () => [...filteredAgencies].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 6),
    [filteredAgencies]
  );

  const recentUsers = useMemo(
    () => [...filteredUsers].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 6),
    [filteredUsers]
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 xl:flex-row xl:items-end xl:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-baseline gap-2">
            <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Platform Overview</h2>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--primary)]">Welcome {user?.fullName || "Admin"}</p>
          </div>
          <p className="text-xs text-[var(--muted)] sm:text-sm">Live platform metrics across users, agencies, bookings, and trips.</p>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-row sm:items-center">
          <select
            value={selectedPreset}
            onChange={(e) => {
              const preset = e.target.value as DatePreset;
              setSelectedPreset(preset);
              if (preset === "Custom range") return;
              const nextRange = getPresetValues(preset);
              setFromDate(nextRange.from);
              setToDate(nextRange.to);
            }}
            className="rounded-md border border-[#d7e3db] bg-white px-3 py-2 text-sm text-slate-700 outline-none"
          >
            {datePresets.map((preset) => (
              <option key={preset} value={preset}>
                {preset}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setSelectedPreset("Custom range");
              setFromDate(e.target.value);
            }}
            className="rounded-md border border-[#d7e3db] bg-white px-3 py-2 text-sm text-slate-700 outline-none"
          />
          <input
            type="date"
            value={toDate}
            min={fromDate}
            onChange={(e) => {
              setSelectedPreset("Custom range");
              setToDate(e.target.value);
            }}
            className="rounded-md border border-[#d7e3db] bg-white px-3 py-2 text-sm text-slate-700 outline-none"
          />
        </div>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Users" value={isLoading ? "..." : String(overview.systemUsers)} />
        <Stat label="Passengers" value={isLoading ? "..." : String(overview.passengerUsers)} />
        <Stat label="Approved Agencies" value={isLoading ? "..." : String(overview.approvedAgencies)} />
        <Stat label="Trips Today" value={isLoading ? "..." : String(overview.todayTrips)} />
        <Stat label="Revenue" value={isLoading ? "..." : money(stats?.revenue || 0)} />
      </div>

      <div className="grid gap-3 xl:grid-cols-[1.15fr_0.85fr]">
        <Card className="p-3 sm:p-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Platform Summary</h3>
            <p className="text-xs text-[var(--muted)]">Client-side filtered live data for the selected dates.</p>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-[#d7e3db] text-left text-[11px] uppercase tracking-wide text-[var(--muted)]">
                  <th className="px-2 py-2 font-semibold">Metric</th>
                  <th className="px-2 py-2 font-semibold">Value</th>
                  <th className="px-2 py-2 font-semibold">Notes</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-[#edf4ef]">
                  <td className="px-2 py-2 font-medium text-slate-900">Users in range</td>
                  <td className="px-2 py-2 text-slate-900">{isLoading ? "..." : overview.systemUsers}</td>
                  <td className="px-2 py-2 text-slate-600">Admin, staff, and agency users</td>
                </tr>
                <tr className="border-b border-[#edf4ef]">
                  <td className="px-2 py-2 font-medium text-slate-900">Passengers in range</td>
                  <td className="px-2 py-2 text-slate-900">{isLoading ? "..." : overview.passengerUsers}</td>
                  <td className="px-2 py-2 text-slate-600">Active passenger accounts only</td>
                </tr>
                <tr className="border-b border-[#edf4ef]">
                  <td className="px-2 py-2 font-medium text-slate-900">Agencies in range</td>
                  <td className="px-2 py-2 text-slate-900">{isLoading ? "..." : filteredAgencies.length}</td>
                  <td className="px-2 py-2 text-slate-600">{overview.pendingAgencies} pending approval</td>
                </tr>
                <tr className="border-b border-[#edf4ef]">
                  <td className="px-2 py-2 font-medium text-slate-900">Trips in range</td>
                  <td className="px-2 py-2 text-slate-900">{isLoading ? "..." : filteredTrips.length}</td>
                  <td className="px-2 py-2 text-slate-600">{overview.todayTrips} on today</td>
                </tr>
                <tr className="border-b border-[#edf4ef]">
                  <td className="px-2 py-2 font-medium text-slate-900">Bookings total</td>
                  <td className="px-2 py-2 text-slate-900">{isLoading ? "..." : stats?.bookings || 0}</td>
                  <td className="px-2 py-2 text-slate-600">All-time backend total</td>
                </tr>
                <tr>
                  <td className="px-2 py-2 font-medium text-slate-900">Revenue total</td>
                  <td className="px-2 py-2 text-slate-900">{isLoading ? "..." : money(stats?.revenue || 0)}</td>
                  <td className="px-2 py-2 text-slate-600">All-time backend total</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-3 sm:p-4">
          <h3 className="text-base font-bold text-slate-900">Recent Agencies</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-[#d7e3db] text-left text-[11px] uppercase tracking-wide text-[var(--muted)]">
                  <th className="px-2 py-2 font-semibold">Agency</th>
                  <th className="px-2 py-2 font-semibold">City</th>
                  <th className="px-2 py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentAgencies.map((agency) => (
                  <tr key={agency.id} className="border-b border-[#edf4ef] last:border-b-0">
                    <td className="px-2 py-2">
                      <p className="font-medium text-slate-900">{agency.agencyName || agency.name}</p>
                      <p className="text-xs text-slate-500">{shortDate(agency.createdAt)}</p>
                    </td>
                    <td className="px-2 py-2 text-slate-600">{agency.city || "-"}</td>
                    <td className="px-2 py-2">
                      <span className={`inline-flex rounded-full px-2 py-1 text-[11px] font-semibold ${statusTone(agency.status)}`}>
                        {agency.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {!isLoading && recentAgencies.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-2 py-3 text-center text-slate-500">No agencies found for this range.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <div className="grid gap-3 xl:grid-cols-2">
        <Card className="p-3 sm:p-4">
          <h3 className="text-base font-bold text-slate-900">Recent Trips</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-[#d7e3db] text-left text-[11px] uppercase tracking-wide text-[var(--muted)]">
                  <th className="px-2 py-2 font-semibold">Route</th>
                  <th className="px-2 py-2 font-semibold">Agency</th>
                  <th className="px-2 py-2 font-semibold">Departure</th>
                  <th className="px-2 py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentTrips.map((trip) => (
                  <tr key={trip.id} className="border-b border-[#edf4ef] last:border-b-0">
                    <td className="px-2 py-2 font-medium text-slate-900">{trip.route.origin} - {trip.route.destination}</td>
                    <td className="px-2 py-2 text-slate-600">{trip.agency.agencyName || trip.agency.name}</td>
                    <td className="px-2 py-2 text-slate-600">{shortDateTime(trip.departureAt)}</td>
                    <td className="px-2 py-2">
                      <span className={`inline-flex rounded-full px-2 py-1 text-[11px] font-semibold ${statusTone(trip.status)}`}>
                        {trip.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {!isLoading && recentTrips.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-2 py-3 text-center text-slate-500">No trips found for this range.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-3 sm:p-4">
          <h3 className="text-base font-bold text-slate-900">Newest Users</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-[#d7e3db] text-left text-[11px] uppercase tracking-wide text-[var(--muted)]">
                  <th className="px-2 py-2 font-semibold">User</th>
                  <th className="px-2 py-2 font-semibold">Role</th>
                  <th className="px-2 py-2 font-semibold">Agency</th>
                  <th className="px-2 py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentUsers.map((user) => (
                  <tr key={user.id} className="border-b border-[#edf4ef] last:border-b-0">
                    <td className="px-2 py-2">
                      <p className="font-medium text-slate-900">{user.fullName}</p>
                      <p className="text-xs text-slate-500">{shortDate(user.createdAt)}</p>
                    </td>
                    <td className="px-2 py-2 text-slate-600">{user.role}</td>
                    <td className="px-2 py-2 text-slate-600">{user.agency?.agencyName || user.agency?.name || "-"}</td>
                    <td className="px-2 py-2">
                      <span className={`inline-flex rounded-full px-2 py-1 text-[11px] font-semibold ${user.isActive === false ? "bg-slate-100 text-slate-600" : "bg-emerald-100 text-emerald-700"}`}>
                        {user.isActive === false ? "Inactive" : "Active"}
                      </span>
                    </td>
                  </tr>
                ))}
                {!isLoading && recentUsers.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-2 py-3 text-center text-slate-500">No users found for this range.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}






