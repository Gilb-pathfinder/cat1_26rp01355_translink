import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Stat } from "@/components/ui/Stat";
import { api } from "@/services/api";

type DatePreset = "Today" | "Yesterday" | "Last 7 days" | "This month" | "Last month" | "Custom range";

type PaymentTicketRow = {
  id: string;
  paidAt: string;
  bookingRef: string;
  passengerName: string;
  agencyName: string;
  route: string;
  amount: number;
  commissionRate: number;
  commissionAmount: number;
  netAmount: number;
};

type CommissionResponse = {
  overview: {
    totalAgencies: number;
    configuredAgencies: number;
    totalGrossRevenue: number;
    totalCommissionAmount: number;
    totalNetRevenue: number;
    totalPaidTickets: number;
  };
  agencies: unknown[];
  recentTickets: PaymentTicketRow[];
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
const money = (value: number) => `RWF ${value.toLocaleString()}`;

export default function AdminPaymentsPage() {
  const defaultRange = getPresetValues("This month");
  const [selectedPreset, setSelectedPreset] = useState<DatePreset>("This month");
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);
  const [tickets, setTickets] = useState<PaymentTicketRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadPayments = async () => {
      setIsLoading(true);
      setError("");
      try {
        const response = await api.get<CommissionResponse>("/admin/commissions");
        setTickets(response.data.recentTickets);
      } catch (err: any) {
        setError(err?.response?.data?.message || "Failed to load payments.");
      } finally {
        setIsLoading(false);
      }
    };

    void loadPayments();
  }, []);

  const activeFrom = fromDate ? startOfDay(fromDate) : null;
  const activeTo = toDate ? endOfDay(toDate) : null;

  const filteredTickets = useMemo(() => {
    if (!activeFrom || !activeTo) return tickets;
    return tickets.filter((ticket) => {
      const paidAt = new Date(ticket.paidAt);
      return paidAt >= activeFrom && paidAt <= activeTo;
    });
  }, [activeFrom, activeTo, tickets]);

  const totals = useMemo(() => ({
    gross: filteredTickets.reduce((sum, ticket) => sum + ticket.amount, 0),
    commission: filteredTickets.reduce((sum, ticket) => sum + ticket.commissionAmount, 0),
    net: filteredTickets.reduce((sum, ticket) => sum + ticket.netAmount, 0)
  }), [filteredTickets]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">Payments Monitoring</h2>
          <p className="text-sm text-[var(--muted)]">Review paid tickets, commission deductions, and agency net amounts.</p>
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

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Stat label="Paid Tickets" value={isLoading ? "..." : String(filteredTickets.length)} />
        <Stat label="Gross Amount" value={isLoading ? "..." : money(totals.gross)} />
        <Stat label="Commission" value={isLoading ? "..." : money(totals.commission)} />
        <Stat label="Net Amount" value={isLoading ? "..." : money(totals.net)} />
      </div>

      <Card>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">Payment Table</h3>
          <span className="text-sm text-[var(--muted)]">{filteredTickets.length} shown</span>
        </div>
        {isLoading ? (
          <p className="mt-3 text-sm text-[var(--muted)]">Loading payments...</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-2 py-2">Paid At</th>
                  <th className="px-2 py-2">Agency</th>
                  <th className="px-2 py-2">Passenger</th>
                  <th className="px-2 py-2">Route</th>
                  <th className="px-2 py-2">Amount</th>
                  <th className="px-2 py-2">Commission</th>
                  <th className="px-2 py-2">Net</th>
                </tr>
              </thead>
              <tbody>
                {filteredTickets.map((ticket) => (
                  <tr key={ticket.id} className="border-t border-[#ecf3ef]">
                    <td className="px-2 py-2 text-xs text-slate-600">{new Date(ticket.paidAt).toLocaleString()}</td>
                    <td className="px-2 py-2 font-medium text-slate-800">{ticket.agencyName}</td>
                    <td className="px-2 py-2 text-slate-600">{ticket.passengerName}</td>
                    <td className="px-2 py-2 text-slate-600">{ticket.route}</td>
                    <td className="px-2 py-2 text-slate-600">{money(ticket.amount)}</td>
                    <td className="px-2 py-2 text-[var(--primary)] font-semibold">{money(ticket.commissionAmount)}</td>
                    <td className="px-2 py-2 text-slate-600">{money(ticket.netAmount)}</td>
                  </tr>
                ))}
                {!isLoading && filteredTickets.length === 0 && (
                  <tr><td colSpan={7} className="px-2 py-4 text-center text-[var(--muted)]">No payments found for this range.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

