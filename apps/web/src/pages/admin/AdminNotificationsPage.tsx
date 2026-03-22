import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";
import type { AdminNotification, AdminNotificationsResponse } from "@/types/notifications";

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

const defaultStats = {
  unread: 0,
  actionRequired: 0,
  resolvedToday: 0
};

export default function AdminNotificationsPage() {
  const defaultRange = getPresetValues("This month");
  const [selectedPreset, setSelectedPreset] = useState<DatePreset>("This month");
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [stats, setStats] = useState(defaultStats);
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadNotifications = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await api.get<AdminNotificationsResponse>("/admin/notifications");
      setNotifications(response.data.notifications || []);
      setStats(response.data.stats || defaultStats);
    } catch (err: any) {
      setNotifications([]);
      setStats(defaultStats);
      setError(err?.response?.data?.message || "Failed to load notifications.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadNotifications();
  }, []);

  const filteredAlerts = useMemo(() => {
    const from = new Date(`${fromDate}T00:00:00`);
    const to = new Date(`${toDate}T23:59:59.999`);
    return notifications.filter((alert) => {
      const createdAt = new Date(alert.createdAt);
      return createdAt >= from && createdAt <= to;
    });
  }, [fromDate, notifications, toDate]);

  const handleMarkRead = async (id: string) => {
    setBusyId(id);
    setError("");
    try {
      await api.patch(`/admin/notifications/${id}/read`);
      await loadNotifications();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to mark notification as read.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setError("");
    try {
      await api.delete(`/admin/notifications/${id}`);
      await loadNotifications();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to delete notification.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Admin Notifications</h2>
          <p className="text-xs text-[var(--muted)]">System alerts, warnings, and recent platform updates.</p>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-row sm:items-center">
          <select value={selectedPreset} onChange={(e) => {
            const preset = e.target.value as DatePreset;
            setSelectedPreset(preset);
            if (preset === "Custom range") return;
            const nextRange = getPresetValues(preset);
            setFromDate(nextRange.from);
            setToDate(nextRange.to);
          }} className="rounded-md border border-[#d7e3db] bg-white px-3 py-1.5 text-xs text-slate-700 outline-none">
            {datePresets.map((preset) => <option key={preset} value={preset}>{preset}</option>)}
          </select>
          <input type="date" value={fromDate} onChange={(e) => { setSelectedPreset("Custom range"); setFromDate(e.target.value); }} className="rounded-md border border-[#d7e3db] bg-white px-3 py-1.5 text-xs text-slate-700 outline-none" />
          <input type="date" value={toDate} min={fromDate} onChange={(e) => { setSelectedPreset("Custom range"); setToDate(e.target.value); }} className="rounded-md border border-[#d7e3db] bg-white px-3 py-1.5 text-xs text-slate-700 outline-none" />
        </div>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

      <div className="grid gap-2 md:grid-cols-3">
        <Card className="p-2.5"><p className="text-[10px] uppercase tracking-wide text-[var(--muted)]">Unread</p><p className="mt-0.5 text-lg font-semibold">{stats.unread}</p></Card>
        <Card className="p-2.5"><p className="text-[10px] uppercase tracking-wide text-[var(--muted)]">Action Required</p><p className="mt-0.5 text-lg font-semibold">{stats.actionRequired}</p></Card>
        <Card className="p-2.5"><p className="text-[10px] uppercase tracking-wide text-[var(--muted)]">Resolved Today</p><p className="mt-0.5 text-lg font-semibold">{stats.resolvedToday}</p></Card>
      </div>

      <Card className="overflow-hidden p-0">
        <div className="flex items-center justify-between px-3.5 py-3">
          <h3 className="text-base font-bold">Notifications</h3>
          <span className="text-xs text-[var(--muted)]">{isLoading ? "Loading..." : `${filteredAlerts.length} shown`}</span>
        </div>
        <div className="overflow-x-auto border-t border-[#e6eee8]">
          <table className="min-w-full text-left text-xs text-slate-700">
            <thead className="bg-[#f8fbf9] text-[10px] uppercase tracking-wide text-[var(--muted)]">
              <tr>
                <th className="px-2 py-1.5">Date</th>
                <th className="px-2 py-1.5">Title</th>
                <th className="px-2 py-1.5">Type</th>
                <th className="px-2 py-1.5">Detail</th>
                <th className="px-2 py-1.5">Status</th>
                <th className="px-2 py-1.5">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredAlerts.map((alert) => (
                <tr key={alert.id} className={`border-t border-[#ecf3ef] ${alert.isRead ? "bg-white" : "bg-[#fcfffd]"}`}>
                  <td className="px-2 py-2 text-[11px] text-slate-600">{new Date(alert.createdAt).toLocaleDateString()}</td>
                  <td className="px-2 py-2 font-medium text-slate-800">{alert.title}</td>
                  <td className="px-2 py-2 text-[var(--primary)]">{alert.type}</td>
                  <td className="px-2 py-2 text-slate-600">{alert.detail}</td>
                  <td className="px-2 py-2">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${alert.isRead ? "bg-slate-100 text-slate-600" : "bg-emerald-50 text-emerald-700"}`}>
                      {alert.isRead ? "READ" : "UNREAD"}
                    </span>
                  </td>
                  <td className="px-2 py-2">
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" variant="outline" className="px-2.5 py-1 text-[10px]" onClick={() => void handleMarkRead(alert.id)} disabled={busyId === alert.id || alert.isRead}>
                        {busyId === alert.id ? "Working..." : alert.isRead ? "Read" : "Mark Read"}
                      </Button>
                      <Button type="button" variant="outline" className="border-red-200 px-2.5 py-1 text-[10px] text-red-600 hover:bg-red-50" onClick={() => void handleDelete(alert.id)} disabled={busyId === alert.id}>
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {!isLoading && filteredAlerts.length === 0 && (
                <tr className="border-t border-[#ecf3ef]">
                  <td className="px-2 py-4 text-xs text-slate-500" colSpan={6}>No notifications found for the selected range.</td>
                </tr>
              )}
              {isLoading && (
                <tr className="border-t border-[#ecf3ef]">
                  <td className="px-2 py-4 text-xs text-slate-500" colSpan={6}>Loading notifications...</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
