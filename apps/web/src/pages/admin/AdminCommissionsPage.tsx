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
  recentTickets: unknown[];
};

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
      const response = await api.get<CommissionResponse>("/admin/service-charges");
      setData(response.data);
      setDraftRates(Object.fromEntries(response.data.agencies.map((agency) => [agency.id, String(agency.commissionRate ?? 0)])));
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load service charge settings.");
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
      setError("Service charge rate must be between 0 and 100.");
      setSuccess("");
      return;
    }

    setIsSavingId(agencyId);
    setError("");
    setSuccess("");
    try {
      await api.patch(`/admin/agencies/${agencyId}/commission-rate`, { commissionRate: value });
      setSuccess("Service charge rate updated.");
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to update service charge rate.");
    } finally {
      setIsSavingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">Service Charges</h2>
          <p className="text-sm text-[var(--muted)]">Configure the percentage deducted from each agency's paid tickets.</p>
        </div>
        <Button variant="outline" onClick={() => void loadData()}>
          Refresh
        </Button>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {success && <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</p>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Stat label="Configured Agencies" value={isLoading || !data ? "..." : `${data.overview.configuredAgencies}/${data.overview.totalAgencies}`} />
        <Stat label="Average Rate" value={isLoading ? "..." : `${avgConfiguredRate.toFixed(1)}%`} />
        <Stat label="Agencies Without Rate" value={isLoading || !data ? "..." : String(Math.max(data.overview.totalAgencies - data.overview.configuredAgencies, 0))} />
      </div>

      <Card className="overflow-x-auto">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Agency Service Charge Configuration</h3>
          <p className="text-sm text-[var(--muted)]">Set the rate for each agency. Earnings are shown on the Gained Fees page.</p>
        </div>

        {isLoading ? (
          <p className="mt-4 text-sm text-[var(--muted)]">Loading service charge settings...</p>
        ) : !data || data.agencies.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--muted)]">No agencies available.</p>
        ) : (
          <div className="mt-4 min-w-[820px]">
            <div className="grid grid-cols-[1.4fr_0.9fr_0.9fr_1fr_1fr] gap-3 rounded-xl border border-[#d7e3db] bg-[#f8fbf9] px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <span>Agency</span>
              <span>Code/City</span>
              <span>Status</span>
              <span>Rate</span>
              <span>Action</span>
            </div>
            <div className="mt-2 space-y-2">
              {data.agencies.map((agency) => (
                <div key={agency.id} className="grid grid-cols-[1.4fr_0.9fr_0.9fr_1fr_1fr] items-center gap-3 rounded-xl border border-[#d7e3db] bg-white px-4 py-3 text-sm text-slate-800">
                  <div>
                    <p className="font-semibold">{agency.agencyName || agency.name}</p>
                  </div>
                  <span>{agency.agencyCode || agency.city || "-"}</span>
                  <span>{agency.status}</span>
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
                  <Button variant="outline" className="justify-center" onClick={() => void saveRate(agency.id)} disabled={isSavingId === agency.id}>
                    {isSavingId === agency.id ? "Saving..." : "Save"}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
