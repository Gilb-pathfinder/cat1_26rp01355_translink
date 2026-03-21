import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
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

export default function PassengerDashboardPage() {
  const defaultRange = getPresetValues("This month");
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [selectedPreset, setSelectedPreset] = useState<DatePreset>("This month");
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      setError("");
      try {
        const response = await api.get<TicketRow[]>("/passenger/my-tickets");
        setTickets(response.data);
      } catch (err: any) {
        setError(err?.response?.data?.message || "Failed to load dashboard data.");
      } finally {
        setIsLoading(false);
      }
    };

    void loadData();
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

  const stats = useMemo(() => {
    const now = new Date();
    const paidTickets = filteredTickets.filter((ticket) => ticket.status === "PAID" || ticket.status === "USED");
    const upcoming = paidTickets.filter((ticket) => new Date(ticket.trip.departureAt) > now);
    const totalSpent = filteredTickets.reduce((sum, ticket) => sum + (ticket.payment?.amount || 0), 0);
    const agencies = new Set(filteredTickets.map((ticket) => ticket.trip.agency.name));

    return {
      activeTickets: upcoming.length,
      bookingsInRange: filteredTickets.length,
      paidCount: paidTickets.length,
      totalSpent,
      agenciesUsed: agencies.size
    };
  }, [filteredTickets]);

  const nextTrip = useMemo(() => {
    const now = Date.now();
    return filteredTickets
      .filter((ticket) => (ticket.status === "PAID" || ticket.status === "USED") && new Date(ticket.trip.departureAt).getTime() > now)
      .sort((a, b) => new Date(a.trip.departureAt).getTime() - new Date(b.trip.departureAt).getTime())[0];
  }, [filteredTickets]);

  const recentTickets = useMemo(() => filteredTickets.slice(0, 8), [filteredTickets]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">Passenger Dashboard</h2>
          <p className="text-sm text-[var(--muted)]">Live overview of your bookings, payments, and upcoming travel.</p>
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
        <Stat label="Active Tickets" value={isLoading ? "..." : String(stats.activeTickets)} />
        <Stat label="Bookings In Range" value={isLoading ? "..." : String(stats.bookingsInRange)} />
        <Stat label="Paid Tickets" value={isLoading ? "..." : String(stats.paidCount)} />
        <Stat label="Total Spent" value={isLoading ? "..." : `RWF ${stats.totalSpent.toLocaleString()}`} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr]">
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold">Travel Summary</h3>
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
                  <td className="px-2 py-2 font-medium text-slate-800">Bookings In Range</td>
                  <td className="px-2 py-2">{isLoading ? "..." : stats.bookingsInRange}</td>
                  <td className="px-2 py-2 text-[var(--muted)]">All tickets created within the selected date range.</td>
                </tr>
                <tr className="border-t border-[#ecf3ef]">
                  <td className="px-2 py-2 font-medium text-slate-800">Paid Tickets</td>
                  <td className="px-2 py-2">{isLoading ? "..." : stats.paidCount}</td>
                  <td className="px-2 py-2 text-[var(--muted)]">Tickets already paid or used.</td>
                </tr>
                <tr className="border-t border-[#ecf3ef]">
                  <td className="px-2 py-2 font-medium text-slate-800">Active Tickets</td>
                  <td className="px-2 py-2">{isLoading ? "..." : stats.activeTickets}</td>
                  <td className="px-2 py-2 text-[var(--muted)]">Upcoming paid trips still ahead of departure time.</td>
                </tr>
                <tr className="border-t border-[#ecf3ef]">
                  <td className="px-2 py-2 font-medium text-slate-800">Agencies Used</td>
                  <td className="px-2 py-2">{isLoading ? "..." : stats.agenciesUsed}</td>
                  <td className="px-2 py-2 text-[var(--muted)]">Unique agencies across your bookings in range.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold">Quick Actions</h3>
            <span className="text-sm text-[var(--muted)]">Passenger tools</span>
          </div>
          <div className="mt-3 grid gap-2 text-sm">
            <div className="rounded-xl border border-[#d7e3db] bg-[#f8fbf9] px-3 py-2 text-slate-600">
              Tickets in range: <span className="font-semibold text-slate-900">{isLoading ? "..." : stats.bookingsInRange}</span>
            </div>
            <div className="rounded-xl border border-[#d7e3db] bg-[#f8fbf9] px-3 py-2 text-slate-600">
              Spend in range: <span className="font-semibold text-slate-900">{isLoading ? "..." : `RWF ${stats.totalSpent.toLocaleString()}`}</span>
            </div>
            <Link to="/routes"><Button variant="outline" className="w-full justify-start">Book New Trip</Button></Link>
            <Link to="/passenger/my-tickets"><Button variant="outline" className="w-full justify-start">View My Tickets</Button></Link>
            <Link to="/passenger/tracking"><Button variant="outline" className="w-full justify-start">Track Active Bus</Button></Link>
            <Link to="/passenger/payments"><Button variant="outline" className="w-full justify-start">Payment History</Button></Link>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.15fr_1fr]">
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold">Next Trip</h3>
            <span className="text-sm text-[var(--muted)]">Upcoming booking</span>
          </div>
          {isLoading ? (
            <p className="mt-3 text-sm text-[var(--muted)]">Loading upcoming trip...</p>
          ) : nextTrip ? (
            <div className="mt-3 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <tbody>
                  <tr className="border-t border-[#ecf3ef]">
                    <td className="px-2 py-3 font-medium text-slate-800">Route</td>
                    <td className="px-2 py-3">{nextTrip.trip.route.origin} - {nextTrip.trip.route.destination}</td>
                  </tr>
                  <tr className="border-t border-[#ecf3ef]">
                    <td className="px-2 py-3 font-medium text-slate-800">Departure</td>
                    <td className="px-2 py-3">{new Date(nextTrip.trip.departureAt).toLocaleString()}</td>
                  </tr>
                  <tr className="border-t border-[#ecf3ef]">
                    <td className="px-2 py-3 font-medium text-slate-800">Agency</td>
                    <td className="px-2 py-3">{nextTrip.trip.agency.name}</td>
                  </tr>
                  <tr className="border-t border-[#ecf3ef]">
                    <td className="px-2 py-3 font-medium text-slate-800">Booking Ref</td>
                    <td className="px-2 py-3">{nextTrip.bookingRef}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-3 text-sm text-[var(--muted)]">No upcoming paid trips for the selected date range.</p>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold">Recent Bookings</h3>
            <span className="text-sm text-[var(--muted)]">{recentTickets.length} records</span>
          </div>
          {isLoading ? (
            <p className="mt-3 text-sm text-[var(--muted)]">Loading recent bookings...</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                  <tr>
                    <th className="px-2 py-2">Booking Ref</th>
                    <th className="px-2 py-2">Route</th>
                    <th className="px-2 py-2">Status</th>
                    <th className="px-2 py-2">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTickets.map((ticket) => (
                    <tr key={ticket.id} className="border-t border-[#ecf3ef]">
                      <td className="px-2 py-2 font-medium text-slate-800">{ticket.bookingRef}</td>
                      <td className="px-2 py-2">{ticket.trip.route.origin} - {ticket.trip.route.destination}</td>
                      <td className="px-2 py-2">{ticket.status}</td>
                      <td className="px-2 py-2">{ticket.payment ? `RWF ${ticket.payment.amount.toLocaleString()}` : "-"}</td>
                    </tr>
                  ))}
                  {recentTickets.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-2 py-4 text-center text-[var(--muted)]">No bookings found for this date range.</td>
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

