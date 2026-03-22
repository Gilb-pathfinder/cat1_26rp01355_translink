import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Stat } from "@/components/ui/Stat";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";

type CommissionAgencyRow = {
  id: string;
  name: string;
  agencyName?: string | null;
  paidTickets: number;
  grossRevenue: number;
  commissionAmount: number;
  netRevenue: number;
};

type CommissionTicketRow = {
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

type CommissionOverview = {
  totalAgencies: number;
  configuredAgencies: number;
  totalGrossRevenue: number;
  totalCommissionAmount: number;
  totalNetRevenue: number;
  totalPaidTickets: number;
};

type CommissionResponse = {
  overview: CommissionOverview;
  agencies: CommissionAgencyRow[];
  recentTickets: CommissionTicketRow[];
};

const formatMoney = (value: number) => `RWF ${value.toLocaleString()}`;

export default function AdminGainedFeesPage() {
  const [data, setData] = useState<CommissionResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await api.get<CommissionResponse>("/admin/gained-fees");
      setData(response.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load gained fees.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const topAgencies = useMemo(() => {
    if (!data) return [];
    return [...data.agencies]
      .sort((a, b) => b.commissionAmount - a.commissionAmount)
      .slice(0, 5);
  }, [data]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">Gained Fees</h2>
          <p className="text-sm text-[var(--muted)]">Review the service charges already earned from paid tickets.</p>
        </div>
        <Button variant="outline" onClick={() => void loadData()}>
          Refresh
        </Button>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Paid Tickets" value={isLoading || !data ? "..." : String(data.overview.totalPaidTickets)} />
        <Stat label="Gross Revenue" value={isLoading || !data ? "..." : formatMoney(data.overview.totalGrossRevenue)} />
        <Stat label="Gained Fees" value={isLoading || !data ? "..." : formatMoney(data.overview.totalCommissionAmount)} />
        <Stat label="Net to Agencies" value={isLoading || !data ? "..." : formatMoney(data.overview.totalNetRevenue)} />
      </div>

      <Card className="overflow-x-auto">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Top Agencies by Gained Fees</h3>
          <p className="text-sm text-[var(--muted)]">Agencies generating the highest service charge totals.</p>
        </div>

        {isLoading ? (
          <p className="mt-4 text-sm text-[var(--muted)]">Loading fee summary...</p>
        ) : !data || topAgencies.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--muted)]">No gained fees yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-2 py-2">Agency</th>
                  <th className="px-2 py-2">Paid Tickets</th>
                  <th className="px-2 py-2">Gross</th>
                  <th className="px-2 py-2">Gained Fees</th>
                  <th className="px-2 py-2">Net to Agency</th>
                </tr>
              </thead>
              <tbody>
                {topAgencies.map((agency) => (
                  <tr key={agency.id} className="border-t border-[#ecf3ef]">
                    <td className="px-2 py-3 font-medium text-slate-800">{agency.agencyName || agency.name}</td>
                    <td className="px-2 py-3 text-slate-600">{agency.paidTickets}</td>
                    <td className="px-2 py-3 text-slate-600">{formatMoney(agency.grossRevenue)}</td>
                    <td className="px-2 py-3 font-semibold text-[var(--primary)]">{formatMoney(agency.commissionAmount)}</td>
                    <td className="px-2 py-3 text-slate-600">{formatMoney(agency.netRevenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="overflow-x-auto">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Recent Gained Fee Breakdown</h3>
          <p className="text-sm text-[var(--muted)]">Recent paid tickets and the service charge earned from each one.</p>
        </div>

        {isLoading ? (
          <p className="mt-4 text-sm text-[var(--muted)]">Loading recent fee breakdown...</p>
        ) : !data || data.recentTickets.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--muted)]">No paid tickets yet.</p>
        ) : (
          <div className="mt-4 min-w-[980px] overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-2 py-2">Paid At</th>
                  <th className="px-2 py-2">Agency</th>
                  <th className="px-2 py-2">Booking Ref</th>
                  <th className="px-2 py-2">Passenger</th>
                  <th className="px-2 py-2">Route</th>
                  <th className="px-2 py-2">Ticket Amount</th>
                  <th className="px-2 py-2">Rate</th>
                  <th className="px-2 py-2">Gained Fee</th>
                  <th className="px-2 py-2">Net to Agency</th>
                </tr>
              </thead>
              <tbody>
                {data.recentTickets.map((ticket) => (
                  <tr key={ticket.id} className="border-t border-[#ecf3ef]">
                    <td className="px-2 py-3 text-slate-600">{new Date(ticket.paidAt).toLocaleString()}</td>
                    <td className="px-2 py-3 font-medium text-slate-800">{ticket.agencyName}</td>
                    <td className="px-2 py-3 text-slate-600">{ticket.bookingRef}</td>
                    <td className="px-2 py-3 text-slate-600">{ticket.passengerName}</td>
                    <td className="px-2 py-3 text-slate-600">{ticket.route}</td>
                    <td className="px-2 py-3 text-slate-600">{formatMoney(ticket.amount)}</td>
                    <td className="px-2 py-3 text-slate-600">{ticket.commissionRate}%</td>
                    <td className="px-2 py-3 font-semibold text-[var(--primary)]">{formatMoney(ticket.commissionAmount)}</td>
                    <td className="px-2 py-3 text-slate-600">{formatMoney(ticket.netAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
