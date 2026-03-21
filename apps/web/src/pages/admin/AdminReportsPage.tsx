import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Stat } from "@/components/ui/Stat";
import { api } from "@/services/api";

type DashboardStats = { users: number; agencies: number; trips: number; bookings: number; revenue: number };
type DatePreset = "Today" | "Yesterday" | "Last 7 days" | "This month" | "Last month" | "Custom range";
const datePresets: DatePreset[] = ["Today", "Yesterday", "Last 7 days", "This month", "Last month", "Custom range"];

const toInputDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const getPresetValues = (preset: Exclude<DatePreset, "Custom range">) => {
  const now = new Date();
  if (preset === "Today") { const today = toInputDate(now); return { from: today, to: today }; }
  if (preset === "Yesterday") { const d = new Date(now); d.setDate(now.getDate() - 1); const day = toInputDate(d); return { from: day, to: day }; }
  if (preset === "Last 7 days") { const s = new Date(now); s.setDate(now.getDate() - 6); return { from: toInputDate(s), to: toInputDate(now) }; }
  if (preset === "This month") { const s = new Date(now.getFullYear(), now.getMonth(), 1); return { from: toInputDate(s), to: toInputDate(now) }; }
  const s = new Date(now.getFullYear(), now.getMonth() - 1, 1); const e = new Date(now.getFullYear(), now.getMonth(), 0); return { from: toInputDate(s), to: toInputDate(e) };
};

const money = (value: number) => `RWF ${value.toLocaleString()}`;

export default function AdminReportsPage() {
  const defaultRange = getPresetValues("This month");
  const [selectedPreset, setSelectedPreset] = useState<DatePreset>("This month");
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      setError("");
      try {
        const res = await api.get<DashboardStats>("/admin/dashboard");
        setStats(res.data);
      } catch (err: any) {
        setError(err?.response?.data?.message || "Failed to load reports data.");
      } finally {
        setIsLoading(false);
      }
    };
    void load();
  }, []);

  const reportRows = useMemo(() => {
    if (!stats) return [];
    return [
      { label: "User Growth Report", value: `${stats.users} users`, note: `Range: ${fromDate} to ${toDate}` },
      { label: "Agency Activity Report", value: `${stats.agencies} agencies`, note: "Use together with agencies module" },
      { label: "Trips Performance Report", value: `${stats.trips} trips`, note: `${stats.bookings} total bookings tracked` },
      { label: "Revenue Summary", value: money(stats.revenue), note: "Based on successful payments" }
    ];
  }, [fromDate, stats, toDate]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">System Reports</h2>
          <p className="text-sm text-[var(--muted)]">High-level reporting summary for operations, finance, and platform activity.</p>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-row sm:items-center">
          <select value={selectedPreset} onChange={(e) => {
            const preset = e.target.value as DatePreset;
            setSelectedPreset(preset);
            if (preset === "Custom range") return;
            const next = getPresetValues(preset);
            setFromDate(next.from);
            setToDate(next.to);
          }} className="rounded-md border border-[#d7e3db] bg-white px-3 py-2 text-sm text-slate-700 outline-none">
            {datePresets.map((preset) => <option key={preset} value={preset}>{preset}</option>)}
          </select>
          <input type="date" value={fromDate} onChange={(e) => { setSelectedPreset("Custom range"); setFromDate(e.target.value); }} className="rounded-md border border-[#d7e3db] bg-white px-3 py-2 text-sm text-slate-700 outline-none" />
          <input type="date" value={toDate} min={fromDate} onChange={(e) => { setSelectedPreset("Custom range"); setToDate(e.target.value); }} className="rounded-md border border-[#d7e3db] bg-white px-3 py-2 text-sm text-slate-700 outline-none" />
        </div>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Stat label="Users" value={isLoading || !stats ? "..." : String(stats.users)} />
        <Stat label="Agencies" value={isLoading || !stats ? "..." : String(stats.agencies)} />
        <Stat label="Bookings" value={isLoading || !stats ? "..." : String(stats.bookings)} />
        <Stat label="Revenue" value={isLoading || !stats ? "..." : money(stats.revenue)} />
      </div>

      <Card>
        <h3 className="text-lg font-bold">Reports Table</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
              <tr>
                <th className="px-2 py-2">Report</th>
                <th className="px-2 py-2">Value</th>
                <th className="px-2 py-2">Notes</th>
              </tr>
            </thead>
            <tbody>
              {reportRows.map((row) => (
                <tr key={row.label} className="border-t border-[#ecf3ef]">
                  <td className="px-2 py-2 font-medium text-slate-800">{row.label}</td>
                  <td className="px-2 py-2 text-slate-600">{row.value}</td>
                  <td className="px-2 py-2 text-slate-600">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

