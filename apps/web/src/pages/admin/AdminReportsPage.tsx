import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { api } from "@/services/api";

type ReportsOverview = {
  totalUsers: number;
  passengerUsers: number;
  systemUsers: number;
  totalAgencies: number;
  approvedAgencies: number;
  pendingAgencies: number;
  totalTrips: number;
  totalBookings: number;
  paidBookings: number;
  revenue: number;
  gainedFees: number;
  netToAgencies: number;
};

type ReportsResponse = {
  range: { from: string; to: string };
  overview: ReportsOverview;
};

type DatePreset = "Today" | "Yesterday" | "Last 7 days" | "This month" | "Last month" | "Custom range";
type ReportRow = {
  id: string;
  report: string;
  metric: string;
  value: string;
  period: string;
  notes: string;
};

const datePresets: DatePreset[] = ["Today", "Yesterday", "Last 7 days", "This month", "Last month", "Custom range"];

const toInputDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const getPresetValues = (preset: Exclude<DatePreset, "Custom range">) => {
  const now = new Date();
  if (preset === "Today") {
    const today = toInputDate(now);
    return { from: today, to: today };
  }
  if (preset === "Yesterday") {
    const previousDay = new Date(now);
    previousDay.setDate(now.getDate() - 1);
    const day = toInputDate(previousDay);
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

const money = (value: number) =>
  new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency: "RWF",
    maximumFractionDigits: 0
  }).format(value || 0);

export default function AdminReportsPage() {
  const defaultRange = getPresetValues("This month");
  const [selectedPreset, setSelectedPreset] = useState<DatePreset>("This month");
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);
  const [data, setData] = useState<ReportsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      setError("");
      try {
        const res = await api.get<ReportsResponse>(`/admin/reports?from=${fromDate}&to=${toDate}`);
        setData(res.data);
      } catch (err: any) {
        setError(err?.response?.data?.message || "Failed to load reports data.");
      } finally {
        setIsLoading(false);
      }
    };

    void load();
  }, [fromDate, toDate]);

  const rangeLabel = `${fromDate} to ${toDate}`;

  const reportRows = useMemo<ReportRow[]>(() => {
    if (!data) return [];
    const overview = data.overview;
    return [
      {
        id: "users",
        report: "User Growth Report",
        metric: "Users created in range",
        value: `${overview.totalUsers} total / ${overview.passengerUsers} passengers / ${overview.systemUsers} system users`,
        period: rangeLabel,
        notes: "Counts real user records created in the selected date range."
      },
      {
        id: "agencies",
        report: "Agency Activity Report",
        metric: "Agencies created in range",
        value: `${overview.totalAgencies} total / ${overview.approvedAgencies} approved / ${overview.pendingAgencies} pending`,
        period: rangeLabel,
        notes: "Reflects actual agency records created during the selected period."
      },
      {
        id: "trips",
        report: "Trips Performance Report",
        metric: "Trips and bookings in range",
        value: `${overview.totalTrips} trips / ${overview.totalBookings} bookings / ${overview.paidBookings} paid bookings`,
        period: rangeLabel,
        notes: "Based on scheduled trip departures and booking records in the selected period."
      },
      {
        id: "revenue",
        report: "Revenue Summary",
        metric: "Successful payments and fees",
        value: `${money(overview.revenue)} gross / ${money(overview.gainedFees)} gained fees / ${money(overview.netToAgencies)} net to agencies`,
        period: rangeLabel,
        notes: "Calculated from real successful payments and stored gained-fee records."
      }
    ];
  }, [data, rangeLabel]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">System Reports</h2>
          <p className="text-sm text-[var(--muted)]">Platform reporting overview in table format for operations, agencies, trips, and revenue.</p>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-row sm:items-center">
          <select
            value={selectedPreset}
            onChange={(e) => {
              const preset = e.target.value as DatePreset;
              setSelectedPreset(preset);
              if (preset === "Custom range") return;
              const next = getPresetValues(preset);
              setFromDate(next.from);
              setToDate(next.to);
            }}
            className="rounded-md border border-[#d7e3db] bg-white px-3 py-2 text-sm text-slate-700 outline-none"
          >
            {datePresets.map((preset) => (
              <option key={preset} value={preset}>{preset}</option>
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

      <Card className="overflow-hidden p-0">
        <div className="flex items-center justify-between px-4 py-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Reports Table</h3>
            <p className="text-xs text-[var(--muted)]">Selected period: {rangeLabel}</p>
          </div>
          <span className="text-sm text-[var(--muted)]">{isLoading ? "Loading..." : `${reportRows.length} reports`}</span>
        </div>
        <div className="overflow-x-auto border-t border-[#e6eee8]">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[#f8fbf9] text-xs uppercase tracking-wide text-[var(--muted)]">
              <tr>
                <th className="px-3 py-3">Report</th>
                <th className="px-3 py-3">Metric</th>
                <th className="px-3 py-3">Value</th>
                <th className="px-3 py-3">Period</th>
                <th className="px-3 py-3">Notes</th>
              </tr>
            </thead>
            <tbody>
              {reportRows.map((row) => (
                <tr key={row.id} className="border-t border-[#ecf3ef] align-top">
                  <td className="px-3 py-3 font-semibold text-slate-900">{row.report}</td>
                  <td className="px-3 py-3 text-slate-700">{row.metric}</td>
                  <td className="px-3 py-3 font-medium text-slate-900">{row.value}</td>
                  <td className="px-3 py-3 text-slate-600">{row.period}</td>
                  <td className="px-3 py-3 text-slate-600">{row.notes}</td>
                </tr>
              ))}
              {!isLoading && reportRows.length === 0 && (
                <tr className="border-t border-[#ecf3ef]">
                  <td className="px-3 py-4 text-sm text-slate-500" colSpan={5}>No report data available for the selected range.</td>
                </tr>
              )}
              {isLoading && (
                <tr className="border-t border-[#ecf3ef]">
                  <td className="px-3 py-4 text-sm text-slate-500" colSpan={5}>Loading reports...</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
