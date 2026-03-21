import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import QRCode from "react-qr-code";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Stat } from "@/components/ui/Stat";
import { api } from "@/services/api";

type TicketRow = {
  id: string;
  bookingRef: string;
  qrCodePayload: string;
  status: string;
  passengerName: string;
  createdAt: string;
  trip: {
    route: { origin: string; destination: string };
    departureAt: string;
    agency: { name: string };
  };
  seat: { seatNumber: string } | null;
  payment: { amount: number; method: string; createdAt: string } | null;
};

type DatePreset = "Today" | "Yesterday" | "Last 7 days" | "This month" | "Last month" | "Custom range";

const datePresets: DatePreset[] = ["Today", "Yesterday", "Last 7 days", "This month", "Last month", "Custom range"];

const getDisplayStatus = (ticket: TicketRow) => {
  if (ticket.status === "USED") return "USED";
  if (ticket.status === "CANCELLED") return "CANCELLED";
  if (ticket.status === "PENDING") return "PENDING";
  if (ticket.status === "PAID" && new Date(ticket.trip.departureAt).getTime() < Date.now()) return "EXPIRED";
  if (ticket.status === "PAID") return "VALID";
  return ticket.status;
};

const getStatusClassName = (status: string) => {
  if (status === "VALID") return "bg-emerald-100 text-emerald-700 border-emerald-200";
  if (status === "USED") return "bg-slate-200 text-slate-700 border-slate-300";
  if (status === "EXPIRED") return "bg-amber-100 text-amber-800 border-amber-200";
  if (status === "CANCELLED") return "bg-red-100 text-red-700 border-red-200";
  return "bg-blue-100 text-blue-700 border-blue-200";
};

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

export default function PassengerTicketsPage() {
  const defaultRange = getPresetValues("This month");
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [activeQrTicket, setActiveQrTicket] = useState<TicketRow | null>(null);
  const [selectedPreset, setSelectedPreset] = useState<DatePreset>("This month");
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadTickets = async () => {
      setIsLoading(true);
      setError("");
      try {
        const response = await api.get<TicketRow[]>("/passenger/my-tickets");
        setTickets(response.data);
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
      const createdAt = new Date(ticket.createdAt);
      return createdAt >= activeFrom && createdAt <= activeTo;
    });
  }, [activeFrom, activeTo, tickets]);

  const stats = useMemo(() => {
    const validTickets = filteredTickets.filter((ticket) => getDisplayStatus(ticket) === "VALID").length;
    const paidAmount = filteredTickets.reduce((sum, ticket) => sum + (ticket.payment?.amount || 0), 0);
    return {
      total: filteredTickets.length,
      valid: validTickets,
      spent: paidAmount
    };
  }, [filteredTickets]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">My Tickets</h2>
          <p className="text-sm text-[var(--muted)]">View your active, used, and expired tickets in one place.</p>
        </div>
        <div className="grid grid-cols-4 gap-2 sm:flex sm:flex-row sm:items-center">
          <select value={selectedPreset} onChange={(e) => { const preset = e.target.value as DatePreset; setSelectedPreset(preset); if (preset === "Custom range") return; const nextRange = getPresetValues(preset); setFromDate(nextRange.from); setToDate(nextRange.to); }} className="h-10 rounded-md border border-[#d7e3db] bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none sm:px-3 sm:py-2 sm:text-sm">
            {datePresets.map((preset) => <option key={preset} value={preset}>{preset}</option>)}
          </select>
          <input type="date" value={fromDate} onChange={(e) => { setSelectedPreset("Custom range"); setFromDate(e.target.value); }} className="h-10 rounded-md border border-[#d7e3db] bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none sm:px-3 sm:py-2 sm:text-sm" />
          <input type="date" value={toDate} min={fromDate} onChange={(e) => { setSelectedPreset("Custom range"); setToDate(e.target.value); }} className="h-10 rounded-md border border-[#d7e3db] bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none sm:px-3 sm:py-2 sm:text-sm" />
          <Link to="/routes"><Button className="h-10 px-2 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm">Book Ticket</Button></Link>
        </div>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="grid grid-cols-3 gap-2">
        <Stat label="Tickets In Range" value={isLoading ? "..." : String(stats.total)} compact className="min-w-0" />
        <Stat label="Valid Tickets" value={isLoading ? "..." : String(stats.valid)} compact className="min-w-0" />
        <Stat label="Paid Amount" value={isLoading ? "..." : `RWF ${stats.spent.toLocaleString()}`} compact className="min-w-0 break-words" />
      </div>

      <Card>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-bold">Ticket List</h3>
          <span className="text-sm text-[var(--muted)]">{filteredTickets.length} records</span>
        </div>
        {isLoading ? (
          <p className="mt-3 text-sm text-[var(--muted)]">Loading tickets...</p>
        ) : (
          <>
            <div className="mt-3 space-y-3 md:hidden">
              {filteredTickets.map((ticket) => {
                const displayStatus = getDisplayStatus(ticket);
                return (
                  <div key={`mobile-${ticket.id}`} className="rounded-lg border border-[#e2ece7] bg-[#fbfdfc] p-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[12px] font-semibold leading-4 text-slate-900">{ticket.trip.route.origin} - {ticket.trip.route.destination}</p>
                        <p className="mt-0.5 text-[9px] leading-3.5 text-[var(--muted)]">{ticket.bookingRef} · {ticket.trip.agency.name}</p>
                      </div>
                      <span className={`inline-flex rounded-full border px-2 py-0.5 text-[8px] font-semibold ${getStatusClassName(displayStatus)}`}>
                        {displayStatus}
                      </span>
                    </div>
                    <div className="mt-1.5 grid grid-cols-2 gap-1.5 text-xs">
                      <div className="rounded-md bg-white px-2 py-1">
                        <p className="text-[8px] uppercase tracking-wide text-[var(--muted)]">Departure</p>
                        <p className="mt-0.5 text-[13px] font-semibold leading-4 text-slate-900">{new Date(ticket.trip.departureAt).toLocaleDateString()}</p>
                      </div>
                      <div className="rounded-md bg-white px-2 py-1">
                        <p className="text-[8px] uppercase tracking-wide text-[var(--muted)]">Seat</p>
                        <p className="mt-0.5 text-[13px] font-semibold leading-4 text-slate-900">{ticket.seat?.seatNumber || "-"}</p>
                      </div>
                      <div className="rounded-md bg-white px-2 py-1">
                        <p className="text-[8px] uppercase tracking-wide text-[var(--muted)]">Paid</p>
                        <p className="mt-0.5 text-[13px] font-semibold leading-4 text-slate-900">RWF {(ticket.payment?.amount || 0).toLocaleString()}</p>
                      </div>
                      <div className="rounded-md bg-white px-2 py-1">
                        <p className="text-[8px] uppercase tracking-wide text-[var(--muted)]">Passenger</p>
                        <p className="mt-0.5 text-[13px] font-semibold leading-4 text-slate-900">{ticket.passengerName}</p>
                      </div>
                    </div>
                    <div className="mt-1.5 grid grid-cols-1 gap-1.5">
                      <Button type="button" variant="outline" className="h-9 px-2 text-xs" onClick={() => setActiveQrTicket(ticket)}>Show QR</Button>
                    </div>
                  </div>
                );
              })}
              {filteredTickets.length === 0 && <p className="rounded-xl border border-[#e2ece7] px-3 py-4 text-center text-sm text-[var(--muted)]">No tickets found for this date range.</p>}
            </div>

            <div className="mt-3 hidden overflow-x-auto md:block">
              <table className="min-w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                  <tr>
                    <th className="px-2 py-2">Booking Ref</th>
                    <th className="px-2 py-2">Route</th>
                    <th className="px-2 py-2">Departure</th>
                    <th className="px-2 py-2">Seat</th>
                    <th className="px-2 py-2">Company</th>
                    <th className="px-2 py-2">Status</th>
                    <th className="px-2 py-2">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTickets.map((ticket) => {
                    const displayStatus = getDisplayStatus(ticket);
                    return (
                      <tr key={ticket.id} className="border-t border-[#ecf3ef]">
                        <td className="px-2 py-2 font-semibold text-slate-800">{ticket.bookingRef}</td>
                        <td className="px-2 py-2">{ticket.trip.route.origin} - {ticket.trip.route.destination}</td>
                        <td className="px-2 py-2 text-xs text-[var(--muted)]">{new Date(ticket.trip.departureAt).toLocaleString()}</td>
                        <td className="px-2 py-2">{ticket.seat?.seatNumber || "-"}</td>
                        <td className="px-2 py-2">{ticket.trip.agency.name}</td>
                        <td className="px-2 py-2">
                          <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold ${getStatusClassName(displayStatus)}`}>
                            {displayStatus}
                          </span>
                        </td>
                        <td className="px-2 py-2">
                          <Button type="button" variant="outline" className="px-2 py-1 text-xs" onClick={() => setActiveQrTicket(ticket)}>Show QR</Button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredTickets.length === 0 && <tr><td colSpan={7} className="px-2 py-4 text-center text-[var(--muted)]">No tickets found for this date range.</td></tr>}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      {activeQrTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button className="absolute inset-0 bg-transparent" aria-label="Close QR popup" onClick={() => setActiveQrTicket(null)} />
          <Card className="relative z-10 w-full max-w-[420px] space-y-2 rounded-[28px] border-2 border-[#86b8a0] p-5 shadow-none">
            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-extrabold leading-none text-slate-900">Ticket QR Code</h3>
              <Button type="button" variant="outline" className="px-3 py-1.5" onClick={() => setActiveQrTicket(null)}>Close</Button>
            </div>
            <p className="text-lg leading-none text-[var(--muted)]">{activeQrTicket.bookingRef} | {activeQrTicket.trip.route.origin} - {activeQrTicket.trip.route.destination}</p>
            <div className="w-fit rounded-3xl border border-[#bfd8cb] p-4">
              <QRCode value={activeQrTicket.qrCodePayload || activeQrTicket.bookingRef} size={270} />
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}


