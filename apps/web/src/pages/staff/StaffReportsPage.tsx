import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Stat } from "@/components/ui/Stat";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";

type StaffDashboardStats = {
  passengersChecked: number;
  scansToday: number;
  boardingQueue: number;
  onTimeDepartures: number;
};

type BoardingLogRow = {
  id: string;
  checkedAt: string;
  boardingStatus: string;
  booking: {
    bookingRef: string;
    passengerName: string;
    seat: { seatNumber: string } | null;
    trip: { route: { origin: string; destination: string } };
  };
};

type DatePreset = "Today" | "Yesterday" | "Last 7 days" | "This month" | "Last month" | "Custom range";

const datePresets: DatePreset[] = ["Today", "Yesterday", "Last 7 days", "This month", "Last month", "Custom range"];
const formatRoute = (log: BoardingLogRow) => `${log.booking.trip.route.origin} - ${log.booking.trip.route.destination}`;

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

export default function StaffReportsPage() {
  const defaultRange = getPresetValues("This month");
  const [stats, setStats] = useState<StaffDashboardStats | null>(null);
  const [logs, setLogs] = useState<BoardingLogRow[]>([]);
  const [selectedPreset, setSelectedPreset] = useState<DatePreset>("This month");
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);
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
      const [statsRes, logsRes] = await Promise.all([
        api.get<StaffDashboardStats>("/staff/dashboard"),
        api.get<BoardingLogRow[]>("/staff/logs")
      ]);
      setStats(statsRes.data);
      setLogs(logsRes.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load staff reports.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    void loadReports(true);
  }, []);

  const activeFrom = fromDate ? startOfDay(fromDate) : null;
  const activeTo = toDate ? endOfDay(toDate) : null;

  const filteredLogs = useMemo(() => {
    if (!activeFrom || !activeTo) return logs;
    return logs.filter((log) => {
      const checkedAt = new Date(log.checkedAt);
      return checkedAt >= activeFrom && checkedAt <= activeTo;
    });
  }, [activeFrom, activeTo, logs]);

  const summary = useMemo(() => {
    const statusMap = filteredLogs.reduce<Record<string, number>>((acc, log) => {
      acc[log.boardingStatus] = (acc[log.boardingStatus] || 0) + 1;
      return acc;
    }, {});
    const routeMap = filteredLogs.reduce<Record<string, number>>((acc, log) => {
      const route = formatRoute(log);
      acc[route] = (acc[route] || 0) + 1;
      return acc;
    }, {});
    const topRoutes = Object.entries(routeMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([route, count]) => ({ route, count }));

    return {
      boarded: statusMap.BOARDED || 0,
      total: filteredLogs.length,
      uniqueRoutes: Object.keys(routeMap).length,
      topRoutes,
      recentLogs: filteredLogs.slice(0, 8)
    };
  }, [filteredLogs]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">Staff Reports</h2>
          <p className="text-sm text-[var(--muted)]">Live reporting on boardings, route activity, and station performance.</p>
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
              <option key={preset} value={preset}>{preset}</option>
            ))}
          </select>
          <input type="date" value={fromDate} onChange={(e) => { setSelectedPreset("Custom range"); setFromDate(e.target.value); }} className="rounded-md border border-[#d7e3db] bg-white px-3 py-2 text-sm text-slate-700 outline-none" />
          <input type="date" value={toDate} min={fromDate} onChange={(e) => { setSelectedPreset("Custom range"); setToDate(e.target.value); }} className="rounded-md border border-[#d7e3db] bg-white px-3 py-2 text-sm text-slate-700 outline-none" />
          <Button variant="outline" onClick={() => void loadReports(false)} disabled={isRefreshing}>{isRefreshing ? "Refreshing..." : "Refresh Report"}</Button>
        </div>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Passengers Checked" value={isLoading || !stats ? "..." : String(summary.total)} />
        <Stat label="Successful Boardings" value={isLoading ? "..." : String(summary.boarded)} />
        <Stat label="Queue Remaining" value={isLoading || !stats ? "..." : String(stats.boardingQueue)} />
        <Stat label="On-Time Departures" value={isLoading || !stats ? "..." : `${stats.onTimeDepartures}%`} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.25fr_1fr]">
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold text-slate-900">Operational Summary</h3>
            <span className="text-sm text-[var(--muted)]">Selected range</span>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-2 py-2">Metric</th>
                  <th className="px-2 py-2">Value</th>
                  <th className="px-2 py-2">Detail</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-[#ecf3ef]">
                  <td className="px-2 py-2 font-medium text-slate-800">Passengers Checked</td>
                  <td className="px-2 py-2">{isLoading ? "..." : summary.total}</td>
                  <td className="px-2 py-2 text-[var(--muted)]">All boarding log entries in the selected range.</td>
                </tr>
                <tr className="border-t border-[#ecf3ef]">
                  <td className="px-2 py-2 font-medium text-slate-800">Successful Boardings</td>
                  <td className="px-2 py-2">{isLoading ? "..." : summary.boarded}</td>
                  <td className="px-2 py-2 text-[var(--muted)]">Passengers confirmed as boarded.</td>
                </tr>
                <tr className="border-t border-[#ecf3ef]">
                  <td className="px-2 py-2 font-medium text-slate-800">Routes Covered</td>
                  <td className="px-2 py-2">{isLoading ? "..." : summary.uniqueRoutes}</td>
                  <td className="px-2 py-2 text-[var(--muted)]">Unique routes handled by staff logs.</td>
                </tr>
                <tr className="border-t border-[#ecf3ef]">
                  <td className="px-2 py-2 font-medium text-slate-800">Queue Remaining</td>
                  <td className="px-2 py-2">{isLoading || !stats ? "..." : stats.boardingQueue}</td>
                  <td className="px-2 py-2 text-[var(--muted)]">Passengers still waiting to board.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold text-slate-900">Top Routes</h3>
            <span className="text-sm text-[var(--muted)]">By boarding count</span>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-2 py-2">Route</th>
                  <th className="px-2 py-2">Boardings</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td className="px-2 py-3 text-[var(--muted)]" colSpan={2}>Loading route summary...</td></tr>
                ) : summary.topRoutes.length === 0 ? (
                  <tr><td className="px-2 py-3 text-[var(--muted)]" colSpan={2}>No route activity available for this range.</td></tr>
                ) : (
                  summary.topRoutes.map((item) => (
                    <tr key={item.route} className="border-t border-[#ecf3ef]">
                      <td className="px-2 py-3 font-medium text-slate-800">{item.route}</td>
                      <td className="px-2 py-3 text-slate-600">{item.count}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-slate-900">Recent Boarding Activity</h3>
          <span className="text-sm text-[var(--muted)]">{summary.recentLogs.length} entries</span>
        </div>
        {isLoading ? (
          <p className="mt-4 text-sm text-[var(--muted)]">Loading recent activity...</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-2 py-2">Time</th>
                  <th className="px-2 py-2">Passenger</th>
                  <th className="px-2 py-2">Booking Ref</th>
                  <th className="px-2 py-2">Route</th>
                  <th className="px-2 py-2">Seat</th>
                  <th className="px-2 py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {summary.recentLogs.map((log) => (
                  <tr key={log.id} className="border-t border-[#ecf3ef]">
                    <td className="px-2 py-3 text-xs text-[var(--muted)]">{new Date(log.checkedAt).toLocaleString()}</td>
                    <td className="px-2 py-3 font-medium text-slate-800">{log.booking.passengerName}</td>
                    <td className="px-2 py-3 text-slate-600">{log.booking.bookingRef}</td>
                    <td className="px-2 py-3 text-slate-600">{formatRoute(log)}</td>
                    <td className="px-2 py-3 text-slate-600">{log.booking.seat?.seatNumber || "-"}</td>
                    <td className="px-2 py-3">{log.boardingStatus}</td>
                  </tr>
                ))}
                {summary.recentLogs.length === 0 && (
                  <tr><td className="px-2 py-4 text-center text-[var(--muted)]" colSpan={6}>No boarding activity recorded for this date range.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

