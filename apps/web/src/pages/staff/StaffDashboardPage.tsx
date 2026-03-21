import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Stat } from "@/components/ui/Stat";
import { api } from "@/services/api";

type StaffDashboardStats = {
  passengersChecked: number;
  scansToday: number;
  boardingQueue: number;
  onTimeDepartures: number;
};

type QueueRow = {
  id: string;
  bookingRef: string;
  passengerName: string;
  trip: { route: { origin: string; destination: string }; departureAt: string };
  seat: { seatNumber: string } | null;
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

export default function StaffDashboardPage() {
  const defaultRange = getPresetValues("This month");
  const [stats, setStats] = useState<StaffDashboardStats | null>(null);
  const [queue, setQueue] = useState<QueueRow[]>([]);
  const [logs, setLogs] = useState<BoardingLogRow[]>([]);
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
        const [statsRes, queueRes, logsRes] = await Promise.all([
          api.get<StaffDashboardStats>("/staff/dashboard"),
          api.get<QueueRow[]>("/staff/queue"),
          api.get<BoardingLogRow[]>("/staff/logs")
        ]);
        setStats(statsRes.data);
        setQueue(queueRes.data);
        setLogs(logsRes.data);
      } catch (err: any) {
        setError(err?.response?.data?.message || "Failed to load staff dashboard.");
      } finally {
        setIsLoading(false);
      }
    };

    void loadDashboard();
  }, []);

  const activeFrom = fromDate ? startOfDay(fromDate) : null;
  const activeTo = toDate ? endOfDay(toDate) : null;

  const filteredQueue = useMemo(() => {
    if (!activeFrom || !activeTo) return queue;
    return queue.filter((row) => {
      const departure = new Date(row.trip.departureAt);
      return departure >= activeFrom && departure <= activeTo;
    });
  }, [activeFrom, activeTo, queue]);

  const filteredLogs = useMemo(() => {
    if (!activeFrom || !activeTo) return logs;
    return logs.filter((log) => {
      const checkedAt = new Date(log.checkedAt);
      return checkedAt >= activeFrom && checkedAt <= activeTo;
    });
  }, [activeFrom, activeTo, logs]);

  const derived = useMemo(() => {
    const routeSet = new Set(filteredQueue.map((row) => `${row.trip.route.origin}-${row.trip.route.destination}`));
    const boardedCount = filteredLogs.filter((log) => log.boardingStatus === "BOARDED").length;
    const pendingCount = Math.max(filteredQueue.length - boardedCount, 0);
    return {
      passengersChecked: filteredLogs.length,
      scansInRange: filteredLogs.length,
      boardingQueue: filteredQueue.length,
      routesCovered: routeSet.size,
      boardedCount,
      pendingCount
    };
  }, [filteredLogs, filteredQueue]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">Staff Dashboard</h2>
          <p className="text-sm text-[var(--muted)]">Live station activity across boarding queue, scans, and recent logs.</p>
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

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Stat label="Passengers Checked" value={isLoading ? "..." : String(derived.passengersChecked)} />
        <Stat label="Boarding Queue" value={isLoading ? "..." : String(derived.boardingQueue)} />
        <Stat label="Routes Covered" value={isLoading ? "..." : String(derived.routesCovered)} />
        <Stat label="On-Time Departures" value={isLoading || !stats ? "..." : `${stats.onTimeDepartures}%`} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold">Operational Summary</h3>
            <span className="text-sm text-[var(--muted)]">Current range</span>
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
                  <td className="px-2 py-2">{isLoading ? "..." : derived.passengersChecked}</td>
                  <td className="px-2 py-2 text-[var(--muted)]">Total boarding logs recorded in the selected range.</td>
                </tr>
                <tr className="border-t border-[#ecf3ef]">
                  <td className="px-2 py-2 font-medium text-slate-800">Successful Boardings</td>
                  <td className="px-2 py-2">{isLoading ? "..." : derived.boardedCount}</td>
                  <td className="px-2 py-2 text-[var(--muted)]">Passengers marked as boarded by staff.</td>
                </tr>
                <tr className="border-t border-[#ecf3ef]">
                  <td className="px-2 py-2 font-medium text-slate-800">Pending Queue</td>
                  <td className="px-2 py-2">{isLoading ? "..." : derived.pendingCount}</td>
                  <td className="px-2 py-2 text-[var(--muted)]">Paid passengers still waiting in upcoming trips.</td>
                </tr>
                <tr className="border-t border-[#ecf3ef]">
                  <td className="px-2 py-2 font-medium text-slate-800">On-Time Departures</td>
                  <td className="px-2 py-2">{isLoading || !stats ? "..." : `${stats.onTimeDepartures}%`}</td>
                  <td className="px-2 py-2 text-[var(--muted)]">Trips not marked delayed or cancelled for today.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold">Quick Actions</h3>
            <span className="text-sm text-[var(--muted)]">Staff tools</span>
          </div>
          <div className="mt-3 grid gap-2 text-sm">
            <div className="rounded-xl border border-[#d7e3db] bg-[#f8fbf9] px-3 py-2 text-slate-600">
              Scans in range: <span className="font-semibold text-slate-900">{isLoading ? "..." : derived.scansInRange}</span>
            </div>
            <div className="rounded-xl border border-[#d7e3db] bg-[#f8fbf9] px-3 py-2 text-slate-600">
              Upcoming queue: <span className="font-semibold text-slate-900">{isLoading ? "..." : derived.boardingQueue}</span>
            </div>
            <Link to="/staff/scanner"><Button variant="outline" className="w-full justify-start">Open QR Scanner</Button></Link>
            <Link to="/staff/boarding"><Button variant="outline" className="w-full justify-start">Start Boarding Session</Button></Link>
            <Link to="/staff/logs"><Button variant="outline" className="w-full justify-start">View Boarding Logs</Button></Link>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_1fr]">
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold">Boarding Queue</h3>
            <span className="text-sm text-[var(--muted)]">{filteredQueue.length} passengers</span>
          </div>
          {isLoading ? (
            <p className="mt-3 text-sm text-[var(--muted)]">Loading queue...</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                  <tr>
                    <th className="px-2 py-2">Passenger</th>
                    <th className="px-2 py-2">Booking Ref</th>
                    <th className="px-2 py-2">Route</th>
                    <th className="px-2 py-2">Departure</th>
                    <th className="px-2 py-2">Seat</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredQueue.slice(0, 8).map((row) => (
                    <tr key={row.id} className="border-t border-[#ecf3ef]">
                      <td className="px-2 py-2">{row.passengerName}</td>
                      <td className="px-2 py-2 font-medium text-slate-800">{row.bookingRef}</td>
                      <td className="px-2 py-2">{row.trip.route.origin} - {row.trip.route.destination}</td>
                      <td className="px-2 py-2 text-xs text-[var(--muted)]">{new Date(row.trip.departureAt).toLocaleString()}</td>
                      <td className="px-2 py-2">{row.seat?.seatNumber || "-"}</td>
                    </tr>
                  ))}
                  {filteredQueue.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-2 py-4 text-center text-[var(--muted)]">
                        No passengers found for the selected date range.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold">Recent Boarding Logs</h3>
            <span className="text-sm text-[var(--muted)]">{filteredLogs.length} records</span>
          </div>
          {isLoading ? (
            <p className="mt-3 text-sm text-[var(--muted)]">Loading logs...</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                  <tr>
                    <th className="px-2 py-2">Passenger</th>
                    <th className="px-2 py-2">Booking Ref</th>
                    <th className="px-2 py-2">Route</th>
                    <th className="px-2 py-2">Status</th>
                    <th className="px-2 py-2">Checked</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.slice(0, 8).map((log) => (
                    <tr key={log.id} className="border-t border-[#ecf3ef]">
                      <td className="px-2 py-2">{log.booking.passengerName}</td>
                      <td className="px-2 py-2 font-medium text-slate-800">{log.booking.bookingRef}</td>
                      <td className="px-2 py-2">{log.booking.trip.route.origin} - {log.booking.trip.route.destination}</td>
                      <td className="px-2 py-2">{log.boardingStatus}</td>
                      <td className="px-2 py-2 text-xs text-[var(--muted)]">{new Date(log.checkedAt).toLocaleString()}</td>
                    </tr>
                  ))}
                  {filteredLogs.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-2 py-4 text-center text-[var(--muted)]">
                        No boarding logs found for the selected date range.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

