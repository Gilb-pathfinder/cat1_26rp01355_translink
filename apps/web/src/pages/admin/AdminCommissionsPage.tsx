import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Stat } from "@/components/ui/Stat";
import { api } from "@/services/api";

type CommissionAgencyRow = {
  id: string;
  name: string;
  agencyName?: string | null;
  agencyCode?: string | null;
  city?: string | null;
  status: string;
  commissionRate?: number | null;
  paidTickets: number;
  grossRevenue: number;
  commissionAmount: number;
  netRevenue: number;
  avgTicketValue: number;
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

export default function AdminCommissionsPage() {
  const [data, setData] = useState<CommissionResponse | null>(null);
  const [draftRates, setDraftRates] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingId, setIsSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await api.get<CommissionResponse>("/admin/commissions");
      setData(response.data);
      setDraftRates(Object.fromEntries(response.data.agencies.map((agency) => [agency.id, String(agency.commissionRate ?? 0)])));
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load commission settings.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const avgConfiguredRate = useMemo(() => {
    if (!data || data.overview.configuredAgencies === 0) return 0;
    const configured = data.agencies.filter((agency) => (agency.commissionRate || 0) > 0);
    if (configured.length === 0) return 0;
    return configured.reduce((sum, agency) => sum + (agency.commissionRate || 0), 0) / configured.length;
  }, [data]);

  const saveRate = async (agencyId: string) => {
    const value = Number(draftRates[agencyId]);
    if (Number.isNaN(value) || value < 0 || value > 100) {
      setError("Commission rate must be between 0 and 100.");
      setSuccess("");
      return;
    }

    setIsSavingId(agencyId);
    setError("");
    setSuccess("");
    try {
      await api.patch(`/admin/agencies/${agencyId}/commission-rate`, { commissionRate: value });
      setSuccess("Commission rate updated.");
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to update commission rate.");
    } finally {
      setIsSavingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">Commission Management</h2>
          <p className="text-sm text-[var(--muted)]">Configure commission fee per agency and see the commission earned on each paid ticket.</p>
        </div>
        <Button variant="outline" onClick={() => void loadData()}>
          Refresh
        </Button>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {success && <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</p>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Configured Agencies" value={isLoading || !data ? "..." : `${data.overview.configuredAgencies}/${data.overview.totalAgencies}`} />
        <Stat label="Average Rate" value={isLoading ? "..." : `${avgConfiguredRate.toFixed(1)}%`} />
        <Stat label="Commission on Tickets" value={isLoading || !data ? "..." : formatMoney(data.overview.totalCommissionAmount)} />
        <Stat label="Net to Agencies" value={isLoading || !data ? "..." : formatMoney(data.overview.totalNetRevenue)} />
      </div>

      <Card className="overflow-x-auto">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Agency Commission Fee</h3>
          <p className="text-sm text-[var(--muted)]">Set the percentage taken from each paid ticket for every agency.</p>
        </div>

        {isLoading ? (
          <p className="mt-4 text-sm text-[var(--muted)]">Loading commission settings...</p>
        ) : !data || data.agencies.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--muted)]">No agencies available.</p>
        ) : (
          <div className="mt-4 min-w-[980px]">
            <div className="grid grid-cols-[1.4fr_0.8fr_0.9fr_0.9fr_1fr_1fr_1fr] gap-3 rounded-xl border border-[#d7e3db] bg-[#f8fbf9] px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <span>Agency</span>
              <span>Rate</span>
              <span>Paid Tickets</span>
              <span>Gross</span>
              <span>Commission</span>
              <span>Net Revenue</span>
              <span>Action</span>
            </div>
            <div className="mt-2 space-y-2">
              {data.agencies.map((agency) => (
                <div key={agency.id} className="grid grid-cols-[1.4fr_0.8fr_0.9fr_0.9fr_1fr_1fr_1fr] items-center gap-3 rounded-xl border border-[#d7e3db] bg-white px-4 py-3 text-sm text-slate-800">
                  <div>
                    <p className="font-semibold">{agency.agencyName || agency.name}</p>
                    <p className="text-xs text-[var(--muted)]">{agency.agencyCode || agency.city || "-"}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={draftRates[agency.id] ?? "0"}
                      onChange={(e) => setDraftRates((current) => ({ ...current, [agency.id]: e.target.value }))}
                      className="w-20 rounded-lg border border-[#d7e3db] px-2 py-1.5 text-sm outline-none"
                    />
                    <span>%</span>
                  </div>
                  <span>{agency.paidTickets}</span>
                  <span>{formatMoney(agency.grossRevenue)}</span>
                  <span className="font-semibold text-[var(--primary)]">{formatMoney(agency.commissionAmount)}</span>
                  <span>{formatMoney(agency.netRevenue)}</span>
                  <Button variant="outline" className="justify-center" onClick={() => void saveRate(agency.id)} disabled={isSavingId === agency.id}>
                    {isSavingId === agency.id ? "Saving..." : "Save"}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      <Card className="overflow-x-auto">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Recent Ticket Commission Breakdown</h3>
          <p className="text-sm text-[var(--muted)]">Preview the commission taken from each recent paid ticket.</p>
        </div>

        {isLoading ? (
          <p className="mt-4 text-sm text-[var(--muted)]">Loading ticket breakdown...</p>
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
                  <th className="px-2 py-2">Route</th>
                  <th className="px-2 py-2">Ticket Amount</th>
                  <th className="px-2 py-2">Rate</th>
                  <th className="px-2 py-2">Commission</th>
                  <th className="px-2 py-2">Net</th>
                </tr>
              </thead>
              <tbody>
                {data.recentTickets.map((ticket) => (
                  <tr key={ticket.id} className="border-t border-[#ecf3ef]">
                    <td className="px-2 py-3 text-slate-600">{new Date(ticket.paidAt).toLocaleString()}</td>
                    <td className="px-2 py-3 font-medium text-slate-800">{ticket.agencyName}</td>
                    <td className="px-2 py-3 text-slate-600">{ticket.bookingRef}</td>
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
