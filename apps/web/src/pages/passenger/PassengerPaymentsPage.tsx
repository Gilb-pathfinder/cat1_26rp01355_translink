import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Stat } from "@/components/ui/Stat";
import { api } from "@/services/api";

type PaymentTicket = {
  id: string;
  bookingRef: string;
  status: string;
  trip: {
    route: { origin: string; destination: string };
    departureAt: string;
  };
  payment: { amount: number; method: string; providerRef: string; createdAt: string } | null;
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

export default function PassengerPaymentsPage() {
  const defaultRange = getPresetValues("This month");
  const [tickets, setTickets] = useState<PaymentTicket[]>([]);
  const [selectedPreset, setSelectedPreset] = useState<DatePreset>("This month");
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadPayments = async () => {
      setIsLoading(true);
      setError("");
      try {
        const response = await api.get<PaymentTicket[]>("/passenger/my-tickets");
        setTickets(response.data);
      } catch (err: any) {
        setError(err?.response?.data?.message || "Failed to load payment history.");
      } finally {
        setIsLoading(false);
      }
    };

    void loadPayments();
  }, []);

  const payments = useMemo(() => tickets.filter((ticket) => ticket.payment), [tickets]);
  const activeFrom = fromDate ? startOfDay(fromDate) : null;
  const activeTo = toDate ? endOfDay(toDate) : null;

  const filteredPayments = useMemo(() => {
    if (!activeFrom || !activeTo) return payments;
    return payments.filter((ticket) => {
      const paidAt = new Date(ticket.payment!.createdAt);
      return paidAt >= activeFrom && paidAt <= activeTo;
    });
  }, [activeFrom, activeTo, payments]);

  const summary = useMemo(() => ({ count: filteredPayments.length, total: filteredPayments.reduce((sum, ticket) => sum + (ticket.payment?.amount || 0), 0) }), [filteredPayments]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">Payment History</h2>
          <p className="text-sm text-[var(--muted)]">Review your completed ticket payments and transaction references.</p>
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
        <Stat label="Payments In Range" value={isLoading ? "..." : String(summary.count)} compact className="min-w-0" />
        <Stat label="Total Paid" value={isLoading ? "..." : `RWF ${summary.total.toLocaleString()}`} compact className="min-w-0 break-words" />
      </div>

      <Card>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-bold">Transactions</h3>
          <span className="text-sm text-[var(--muted)]">{filteredPayments.length} records</span>
        </div>
        {isLoading ? (
          <p className="mt-3 text-sm text-[var(--muted)]">Loading payments...</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-2 py-2">Booking Ref</th>
                  <th className="px-2 py-2">Route</th>
                  <th className="px-2 py-2">Amount</th>
                  <th className="px-2 py-2">Method</th>
                  <th className="px-2 py-2">Provider Ref</th>
                  <th className="px-2 py-2">Paid At</th>
                </tr>
              </thead>
              <tbody>
                {filteredPayments.map((ticket) => (
                  <tr key={ticket.id} className="border-t border-[#ecf3ef]">
                    <td className="px-2 py-2 font-semibold text-slate-800">{ticket.bookingRef}</td>
                    <td className="px-2 py-2">{ticket.trip.route.origin} - {ticket.trip.route.destination}</td>
                    <td className="px-2 py-2">RWF {ticket.payment!.amount.toLocaleString()}</td>
                    <td className="px-2 py-2">{ticket.payment!.method}</td>
                    <td className="px-2 py-2">{ticket.payment!.providerRef}</td>
                    <td className="px-2 py-2 text-xs text-[var(--muted)]">{new Date(ticket.payment!.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
                {filteredPayments.length === 0 && <tr><td colSpan={6} className="px-2 py-4 text-center text-[var(--muted)]">No payments found for this date range.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}


