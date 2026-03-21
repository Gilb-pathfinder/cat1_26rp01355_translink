import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Stat } from "@/components/ui/Stat";
import { api } from "@/services/api";

type TicketRow = {
  id: string;
  bookingRef: string;
  status: string;
  createdAt: string;
  trip: {
    route: { origin: string; destination: string };
    departureAt: string;
  };
};

type TrackingData = {
  bookingId: string;
  busPlate: string;
  route: string;
  estimatedArrival: string;
  liveLocation: { lat: number; lng: number; label: string };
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

export default function PassengerTrackingPage() {
  const defaultRange = getPresetValues("This month");
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [selectedBookingId, setSelectedBookingId] = useState("");
  const [tracking, setTracking] = useState<TrackingData | null>(null);
  const [selectedPreset, setSelectedPreset] = useState<DatePreset>("This month");
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);
  const [isLoading, setIsLoading] = useState(true);
  const [isTracking, setIsTracking] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadTickets = async () => {
      setIsLoading(true);
      setError("");
      try {
        const response = await api.get<TicketRow[]>("/passenger/my-tickets");
        const activeTickets = response.data.filter((ticket) => ticket.status === "PAID" || ticket.status === "USED");
        setTickets(activeTickets);
      } catch (err: any) {
        setError(err?.response?.data?.message || "Failed to load tickets.");
      } finally {
        setIsLoading(false);
      }
    };

    void loadTickets();
  }, []);

  const activeFrom = fromDate ? startOfDay(fromDate) : null;
  const activeTo = toDate ? endOfDay(toDate) : null;

  const filteredTickets = useMemo(() => {
    if (!activeFrom || !activeTo) return tickets;
    return tickets.filter((ticket) => {
      const departureAt = new Date(ticket.trip.departureAt);
      return departureAt >= activeFrom && departureAt <= activeTo;
    });
  }, [activeFrom, activeTo, tickets]);

  useEffect(() => {
    if (!filteredTickets.find((ticket) => ticket.id === selectedBookingId)) {
      setSelectedBookingId(filteredTickets[0]?.id || "");
      setTracking(null);
    }
  }, [filteredTickets, selectedBookingId]);

  const handleTrack = async () => {
    if (!selectedBookingId) return;
    setIsTracking(true);
    setError("");
    try {
      const response = await api.get<TrackingData>(`/passenger/tracking/${selectedBookingId}`);
      setTracking(response.data);
    } catch (err: any) {
      setTracking(null);
      setError(err?.response?.data?.message || "Failed to fetch live tracking.");
    } finally {
      setIsTracking(false);
    }
  };

  const stats = useMemo(() => ({ total: filteredTickets.length, upcoming: filteredTickets.filter((ticket) => new Date(ticket.trip.departureAt).getTime() > Date.now()).length }), [filteredTickets]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">Track Bus</h2>
          <p className="text-sm text-[var(--muted)]">Track your available trips and monitor live location details.</p>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-row sm:items-center">
          <select value={selectedPreset} onChange={(e) => { const preset = e.target.value as DatePreset; setSelectedPreset(preset); if (preset === "Custom range") return; const nextRange = getPresetValues(preset); setFromDate(nextRange.from); setToDate(nextRange.to); }} className="h-10 rounded-md border border-[#d7e3db] bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none sm:px-3 sm:py-2 sm:text-sm">
            {datePresets.map((preset) => <option key={preset} value={preset}>{preset}</option>)}
          </select>
          <input type="date" value={fromDate} onChange={(e) => { setSelectedPreset("Custom range"); setFromDate(e.target.value); }} className="h-10 rounded-md border border-[#d7e3db] bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none sm:px-3 sm:py-2 sm:text-sm" />
          <input type="date" value={toDate} min={fromDate} onChange={(e) => { setSelectedPreset("Custom range"); setToDate(e.target.value); }} className="h-10 rounded-md border border-[#d7e3db] bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none sm:px-3 sm:py-2 sm:text-sm" />
        </div>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="grid grid-cols-2 gap-2">
        <Stat label="Trips In Range" value={isLoading ? "..." : String(stats.total)} compact className="min-w-0" />
        <Stat label="Upcoming Trips" value={isLoading ? "..." : String(stats.upcoming)} compact className="min-w-0" />
      </div>

      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-bold">Select Trip</h3>
          <span className="text-sm text-[var(--muted)]">{filteredTickets.length} available</span>
        </div>
        {isLoading ? (
          <p className="text-sm text-[var(--muted)]">Loading trackable tickets...</p>
        ) : filteredTickets.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">No paid tickets available for tracking in this date range.</p>
        ) : (
          <>
            <select className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" value={selectedBookingId} onChange={(e) => setSelectedBookingId(e.target.value)}>
              {filteredTickets.map((ticket) => (
                <option key={ticket.id} value={ticket.id}>{ticket.bookingRef} - {ticket.trip.route.origin} to {ticket.trip.route.destination}</option>
              ))}
            </select>
            <Button onClick={() => void handleTrack()} disabled={isTracking}>{isTracking ? "Loading..." : "Track Now"}</Button>
          </>
        )}
      </Card>

      {tracking && (
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold">Live Tracking</h3>
            <span className="text-sm text-[var(--muted)]">Current trip</span>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <tbody>
                <tr className="border-t border-[#ecf3ef]"><td className="px-2 py-3 font-medium text-slate-800">Route</td><td className="px-2 py-3">{tracking.route}</td></tr>
                <tr className="border-t border-[#ecf3ef]"><td className="px-2 py-3 font-medium text-slate-800">Bus Plate</td><td className="px-2 py-3">{tracking.busPlate}</td></tr>
                <tr className="border-t border-[#ecf3ef]"><td className="px-2 py-3 font-medium text-slate-800">Estimated Arrival</td><td className="px-2 py-3">{new Date(tracking.estimatedArrival).toLocaleString()}</td></tr>
                <tr className="border-t border-[#ecf3ef]"><td className="px-2 py-3 font-medium text-slate-800">Live Location</td><td className="px-2 py-3">{tracking.liveLocation.label} ({tracking.liveLocation.lat}, {tracking.liveLocation.lng})</td></tr>
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}


