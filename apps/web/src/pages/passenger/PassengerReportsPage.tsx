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
    agency: { name: string };
  };
  payment: { amount: number; createdAt: string } | null;
};

type DatePreset = "Today" | "Yesterday" | "Last 7 days" | "This month" | "Last month" | "Custom range";
const datePresets: DatePreset[] = ["Today", "Yesterday", "Last 7 days", "This month", "Last month", "Custom range"];
const formatRoute = (ticket: TicketRow) => `${ticket.trip.route.origin} - ${ticket.trip.route.destination}`;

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

export default function PassengerReportsPage() {
  const defaultRange = getPresetValues("This month");
  const [tickets, setTickets] = useState<TicketRow[]>([]);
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
      const response = await api.get<TicketRow[]>("/passenger/my-tickets");
      setTickets(response.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load passenger reports.");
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

  const filteredTickets = useMemo(() => {
    if (!activeFrom || !activeTo) return tickets;
    return tickets.filter((ticket) => {
      const createdAt = new Date(ticket.createdAt);
      return createdAt >= activeFrom && createdAt <= activeTo;
    });
  }, [activeFrom, activeTo, tickets]);

  const report = useMemo(() => {
    const paidTickets = filteredTickets.filter((ticket) => ticket.status === "PAID" || ticket.status === "USED");
    const totalSpent = filteredTickets.reduce((sum, ticket) => sum + (ticket.payment?.amount || 0), 0);
    const routeMap = filteredTickets.reduce<Record<string, number>>((acc, ticket) => {
      const route = formatRoute(ticket);
      acc[route] = (acc[route] || 0) + 1;
      return acc;
    }, {});
    const agencyMap = filteredTickets.reduce<Record<string, number>>((acc, ticket) => {
      const agency = ticket.trip.agency.name;
      acc[agency] = (acc[agency] || 0) + 1;
      return acc;
    }, {});

    return {
      totalBookings: filteredTickets.length,
      paidTickets: paidTickets.length,
      totalSpent,
      uniqueRoutes: Object.keys(routeMap).length,
      topRoutes: Object.entries(routeMap).sort((a, b) => b[1] - a[1]).slice(0, 5),
      topAgencies: Object.entries(agencyMap).sort((a, b) => b[1] - a[1]).slice(0, 4),
      recentTickets: filteredTickets.slice().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 8)
    };
  }, [filteredTickets]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">Passenger Reports</h2>
          <p className="text-sm text-[var(--muted)]">Review your booking activity, spending, and travel patterns.</p>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-row sm:items-center">
          <select value={selectedPreset} onChange={(e) => { const preset = e.target.value as DatePreset; setSelectedPreset(preset); if (preset === "Custom range") return; const nextRange = getPresetValues(preset); setFromDate(nextRange.from); setToDate(nextRange.to); }} className="rounded-md border border-[#d7e3db] bg-white px-3 py-2 text-sm text-slate-700 outline-none">
            {datePresets.map((preset) => <option key={preset} value={preset}>{preset}</option>)}
          </select>
          <input type="date" value={fromDate} onChange={(e) => { setSelectedPreset("Custom range"); setFromDate(e.target.value); }} className="rounded-md border border-[#d7e3db] bg-white px-3 py-2 text-sm text-slate-700 outline-none" />
          <input type="date" value={toDate} min={fromDate} onChange={(e) => { setSelectedPreset("Custom range"); setToDate(e.target.value); }} className="rounded-md border border-[#d7e3db] bg-white px-3 py-2 text-sm text-slate-700 outline-none" />
          <Button variant="outline" onClick={() => void loadReports(false)} disabled={isRefreshing}>{isRefreshing ? "Refreshing..." : "Refresh Report"}</Button>
        </div>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total Bookings" value={isLoading ? "..." : String(report.totalBookings)} />
        <Stat label="Paid Tickets" value={isLoading ? "..." : String(report.paidTickets)} />
        <Stat label="Unique Routes" value={isLoading ? "..." : String(report.uniqueRoutes)} />
        <Stat label="Total Spent" value={isLoading ? "..." : `RWF ${report.totalSpent.toLocaleString()}`} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold text-slate-900">Top Travel Routes</h3>
            <span className="text-sm text-[var(--muted)]">Most booked</span>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr><th className="px-2 py-2">Route</th><th className="px-2 py-2">Bookings</th></tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td className="px-2 py-3 text-[var(--muted)]" colSpan={2}>Loading route data...</td></tr>
                ) : report.topRoutes.length === 0 ? (
                  <tr><td className="px-2 py-3 text-[var(--muted)]" colSpan={2}>No route history available for this range.</td></tr>
                ) : (
                  report.topRoutes.map(([route, count]) => (
                    <tr key={route} className="border-t border-[#ecf3ef]"><td className="px-2 py-3 font-medium text-slate-800">{route}</td><td className="px-2 py-3 text-slate-600">{count}</td></tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold text-slate-900">Top Agencies</h3>
            <span className="text-sm text-[var(--muted)]">Most used</span>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr><th className="px-2 py-2">Agency</th><th className="px-2 py-2">Bookings</th></tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td className="px-2 py-3 text-[var(--muted)]" colSpan={2}>Loading agency data...</td></tr>
                ) : report.topAgencies.length === 0 ? (
                  <tr><td className="px-2 py-3 text-[var(--muted)]" colSpan={2}>No agency history available for this range.</td></tr>
                ) : (
                  report.topAgencies.map(([agency, count]) => (
                    <tr key={agency} className="border-t border-[#ecf3ef]"><td className="px-2 py-3 font-medium text-slate-800">{agency}</td><td className="px-2 py-3 text-slate-600">{count}</td></tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-slate-900">Recent Booking Activity</h3>
          <span className="text-sm text-[var(--muted)]">{report.recentTickets.length} records</span>
        </div>
        {isLoading ? (
          <p className="mt-4 text-sm text-[var(--muted)]">Loading recent bookings...</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-2 py-2">Date</th>
                  <th className="px-2 py-2">Booking Ref</th>
                  <th className="px-2 py-2">Agency</th>
                  <th className="px-2 py-2">Route</th>
                  <th className="px-2 py-2">Status</th>
                  <th className="px-2 py-2">Amount</th>
                </tr>
              </thead>
              <tbody>
                {report.recentTickets.map((ticket) => (
                  <tr key={ticket.id} className="border-t border-[#ecf3ef]">
                    <td className="px-2 py-3 text-xs text-[var(--muted)]">{new Date(ticket.createdAt).toLocaleString()}</td>
                    <td className="px-2 py-3 font-medium text-slate-800">{ticket.bookingRef}</td>
                    <td className="px-2 py-3 text-slate-600">{ticket.trip.agency.name}</td>
                    <td className="px-2 py-3 text-slate-600">{formatRoute(ticket)}</td>
                    <td className="px-2 py-3">{ticket.status}</td>
                    <td className="px-2 py-3 text-slate-600">RWF {(ticket.payment?.amount || 0).toLocaleString()}</td>
                  </tr>
                ))}
                {report.recentTickets.length === 0 && <tr><td className="px-2 py-4 text-center text-[var(--muted)]" colSpan={6}>No bookings recorded for this date range.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

