import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Stat } from "@/components/ui/Stat";
import { api } from "@/services/api";

type QueueRow = {
  id: string;
  bookingRef: string;
  passengerName: string;
  status: string;
  seat: { seatNumber: string } | null;
  trip: { departureAt: string; route: { origin: string; destination: string } };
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

export default function StaffBoardingPage() {
  const defaultRange = getPresetValues("This month");
  const [queue, setQueue] = useState<QueueRow[]>([]);
  const [selectedPreset, setSelectedPreset] = useState<DatePreset>("This month");
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);
  const [isLoading, setIsLoading] = useState(true);
  const [isBoardingId, setIsBoardingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadQueue = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await api.get<QueueRow[]>("/staff/queue");
      setQueue(response.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load boarding queue.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadQueue();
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

  const summary = useMemo(() => {
    const routes = new Set(filteredQueue.map((row) => `${row.trip.route.origin}-${row.trip.route.destination}`));
    return {
      queueCount: filteredQueue.length,
      routeCount: routes.size,
      earliestDeparture: filteredQueue.length > 0 ? filteredQueue.map((row) => new Date(row.trip.departureAt).getTime()).sort((a, b) => a - b)[0] : null
    };
  }, [filteredQueue]);

  const handleBoard = async (bookingId: string) => {
    setIsBoardingId(bookingId);
    setError("");
    setSuccess("");
    try {
      await api.post(`/staff/board/${bookingId}`);
      setSuccess("Passenger boarded successfully.");
      await loadQueue();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to board passenger.");
    } finally {
      setIsBoardingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">Boarding Management</h2>
          <p className="text-sm text-[var(--muted)]">Process the live boarding queue and monitor upcoming departures.</p>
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
          <Button variant="outline" onClick={() => void loadQueue()}>Refresh Queue</Button>
        </div>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {success && <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">{success}</p>}

      <div className="grid gap-4 md:grid-cols-3">
        <Stat label="Passengers In Queue" value={isLoading ? "..." : String(summary.queueCount)} />
        <Stat label="Routes Covered" value={isLoading ? "..." : String(summary.routeCount)} />
        <Stat label="Next Departure" value={isLoading ? "..." : summary.earliestDeparture ? new Date(summary.earliestDeparture).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "-"} />
      </div>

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
                  <th className="px-2 py-2">Booking Ref</th>
                  <th className="px-2 py-2">Passenger</th>
                  <th className="px-2 py-2">Route</th>
                  <th className="px-2 py-2">Departure</th>
                  <th className="px-2 py-2">Seat</th>
                  <th className="px-2 py-2">Status</th>
                  <th className="px-2 py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredQueue.map((row) => (
                  <tr key={row.id} className="border-t border-[#ecf3ef]">
                    <td className="px-2 py-2 font-semibold text-slate-800">{row.bookingRef}</td>
                    <td className="px-2 py-2">{row.passengerName}</td>
                    <td className="px-2 py-2">{row.trip.route.origin} - {row.trip.route.destination}</td>
                    <td className="px-2 py-2 text-xs text-[var(--muted)]">{new Date(row.trip.departureAt).toLocaleString()}</td>
                    <td className="px-2 py-2">{row.seat?.seatNumber || "-"}</td>
                    <td className="px-2 py-2">{row.status}</td>
                    <td className="px-2 py-2">
                      <Button onClick={() => void handleBoard(row.id)} disabled={isBoardingId === row.id}>
                        {isBoardingId === row.id ? "Boarding..." : "Board"}
                      </Button>
                    </td>
                  </tr>
                ))}
                {filteredQueue.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-2 py-4 text-center text-[var(--muted)]">No passengers waiting in boarding queue for this date range.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

