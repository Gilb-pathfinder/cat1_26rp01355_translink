import { useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { notificationsAlerts, notificationsStats } from "@/lib/notificationsMock";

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

const alertRows = notificationsAlerts.map((alert, index) => ({
  ...alert,
  date: new Date(Date.now() - index * 86400000)
}));

export default function AdminNotificationsPage() {
  const defaultRange = getPresetValues("This month");
  const [selectedPreset, setSelectedPreset] = useState<DatePreset>("This month");
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);

  const filteredAlerts = useMemo(() => {
    const from = new Date(`${fromDate}T00:00:00`);
    const to = new Date(`${toDate}T23:59:59.999`);
    return alertRows.filter((alert) => alert.date >= from && alert.date <= to);
  }, [fromDate, toDate]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">Admin Notifications</h2>
          <p className="text-sm text-[var(--muted)]">Track system alerts, warnings, and recent platform updates.</p>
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

      <div className="grid gap-4 md:grid-cols-3">
        <Card><p className="text-xs uppercase tracking-wide text-[var(--muted)]">Unread</p><p className="mt-1 text-2xl font-semibold">{notificationsStats.unread}</p></Card>
        <Card><p className="text-xs uppercase tracking-wide text-[var(--muted)]">Action Required</p><p className="mt-1 text-2xl font-semibold">{notificationsStats.actionRequired}</p></Card>
        <Card><p className="text-xs uppercase tracking-wide text-[var(--muted)]">Resolved Today</p><p className="mt-1 text-2xl font-semibold">{notificationsStats.resolvedToday}</p></Card>
      </div>

      <Card>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">Notifications Table</h3>
          <span className="text-sm text-[var(--muted)]">{filteredAlerts.length} shown</span>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
              <tr>
                <th className="px-2 py-2">Date</th>
                <th className="px-2 py-2">Title</th>
                <th className="px-2 py-2">Type</th>
                <th className="px-2 py-2">Detail</th>
              </tr>
            </thead>
            <tbody>
              {filteredAlerts.map((alert) => (
                <tr key={alert.id} className="border-t border-[#ecf3ef]">
                  <td className="px-2 py-2 text-xs text-slate-600">{alert.date.toLocaleDateString()}</td>
                  <td className="px-2 py-2 font-medium text-slate-800">{alert.title}</td>
                  <td className="px-2 py-2 text-[var(--primary)]">{alert.type}</td>
                  <td className="px-2 py-2 text-slate-600">{alert.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

