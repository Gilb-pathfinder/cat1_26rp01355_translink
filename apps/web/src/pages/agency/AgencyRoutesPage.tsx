import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";

type DatePreset = "Today" | "Yesterday" | "Last 7 days" | "This month" | "Last month" | "Custom range";

type RouteRow = {
  id: string;
  origin: string;
  destination: string;
  basePrice: number;
  distanceKm: number;
  status: string;
  createdAt: string;
};

type RouteForm = {
  origin: string;
  destination: string;
  basePrice: string;
  distanceKm: string;
};

const datePresets: DatePreset[] = ["Today", "Yesterday", "Last 7 days", "This month", "Last month", "Custom range"];
const initialForm: RouteForm = { origin: "", destination: "", basePrice: "", distanceKm: "" };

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

export default function AgencyRoutesPage() {
  const defaultRange = getPresetValues("This month");
  const [routes, setRoutes] = useState<RouteRow[]>([]);
  const [form, setForm] = useState<RouteForm>(initialForm);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isActioning, setIsActioning] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<RouteForm>(initialForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedPreset, setSelectedPreset] = useState<DatePreset>("This month");
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);

  const activeFrom = fromDate ? startOfDay(fromDate) : null;
  const activeTo = toDate ? endOfDay(toDate) : null;

  const loadRoutes = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await api.get<RouteRow[]>("/agency/routes");
      setRoutes(response.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load routes.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadRoutes();
  }, []);

  const filteredRoutes = useMemo(() => {
    if (!activeFrom || !activeTo) return routes;
    return routes.filter((route) => {
      const createdAt = new Date(route.createdAt);
      return createdAt >= activeFrom && createdAt <= activeTo;
    });
  }, [activeFrom, activeTo, routes]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await api.post("/agency/routes", {
        origin: form.origin,
        destination: form.destination,
        basePrice: Number(form.basePrice),
        distanceKm: Number(form.distanceKm)
      });
      setForm(initialForm);
      setShowForm(false);
      setSuccess("Route created.");
      await loadRoutes();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to create route.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const startEdit = (route: RouteRow) => {
    setEditingId(route.id);
    setEditForm({
      origin: route.origin,
      destination: route.destination,
      basePrice: String(route.basePrice),
      distanceKm: String(route.distanceKm)
    });
    setError("");
    setSuccess("");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm(initialForm);
  };

  const saveEdit = async () => {
    if (!editingId) return;
    setIsActioning(true);
    setError("");
    setSuccess("");
    try {
      await api.patch(`/agency/routes/${editingId}`, {
        origin: editForm.origin,
        destination: editForm.destination,
        basePrice: Number(editForm.basePrice),
        distanceKm: Number(editForm.distanceKm)
      });
      setSuccess("Route updated.");
      cancelEdit();
      await loadRoutes();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to update route.");
    } finally {
      setIsActioning(false);
    }
  };

  const toggleRouteStatus = async (route: RouteRow) => {
    const nextStatus = route.status === "INACTIVE" ? "ACTIVE" : "INACTIVE";
    setIsActioning(true);
    setError("");
    setSuccess("");
    try {
      await api.patch(`/agency/routes/${route.id}/status`, { status: nextStatus });
      setSuccess(nextStatus === "ACTIVE" ? "Route activated." : "Route deactivated.");
      await loadRoutes();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to update route status.");
    } finally {
      setIsActioning(false);
    }
  };

  const deleteRoute = async (routeId: string) => {
    const confirmed = window.confirm("Delete this route?");
    if (!confirmed) return;
    setIsActioning(true);
    setError("");
    setSuccess("");
    try {
      await api.delete(`/agency/routes/${routeId}`);
      setSuccess("Route deleted.");
      await loadRoutes();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to delete route.");
    } finally {
      setIsActioning(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">Routes Management</h2>
          <p className="text-sm text-[var(--muted)]">Create and manage agency routes.</p>
        </div>
        <div className="grid grid-cols-4 gap-2 sm:flex sm:flex-row sm:items-center">
          <select
            value={selectedPreset}
            onChange={(e) => {
              const preset = e.target.value as DatePreset;
              setSelectedPreset(preset);
              if (preset === "Custom range") return;
              const nextRange = getPresetValues(preset);
              setFromDate(nextRange.from);
              setToDate(nextRange.to);
            }}
            className="h-10 rounded-md border border-[#d7e3db] bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none sm:px-3 sm:py-2 sm:text-sm"
          >
            {datePresets.map((preset) => (
              <option key={preset} value={preset}>{preset}</option>
            ))}
          </select>
          <input type="date" value={fromDate} onChange={(e) => { setSelectedPreset("Custom range"); setFromDate(e.target.value); }} className="h-10 rounded-md border border-[#d7e3db] bg-white px-2 py-1.5 text-xs text-slate-700 outline-none sm:px-3 sm:py-2 sm:text-sm" />
          <input type="date" value={toDate} min={fromDate} onChange={(e) => { setSelectedPreset("Custom range"); setToDate(e.target.value); }} className="h-10 rounded-md border border-[#d7e3db] bg-white px-2 py-1.5 text-xs text-slate-700 outline-none sm:px-3 sm:py-2 sm:text-sm" />
          <Button type="button" className="h-10 px-2 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm" onClick={() => setShowForm(true)}>Create Route</Button>
        </div>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {success && <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">{success}</p>}

      <Card>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">Agency Routes</h3>
          <span className="text-sm text-[var(--muted)]">{filteredRoutes.length} total</span>
        </div>
        {isLoading ? (
          <p className="mt-3 text-sm text-[var(--muted)]">Loading routes...</p>
        ) : (
          <>
            <div className="mt-3 space-y-3 md:hidden">
              {filteredRoutes.map((route) => (
                <div key={`mobile-${route.id}`} className="rounded-lg border border-[#e2ece7] bg-[#fbfdfc] p-2">
                  {editingId === route.id ? (
                    <div className="space-y-2">
                      <div className="grid gap-2">
                        <input className="rounded-lg border border-[#d7e3db] p-2 text-sm" value={editForm.origin} onChange={(e) => setEditForm((p) => ({ ...p, origin: e.target.value }))} />
                        <input className="rounded-lg border border-[#d7e3db] p-2 text-sm" value={editForm.destination} onChange={(e) => setEditForm((p) => ({ ...p, destination: e.target.value }))} />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input className="rounded-lg border border-[#d7e3db] p-2 text-sm" type="number" min={1} value={editForm.basePrice} onChange={(e) => setEditForm((p) => ({ ...p, basePrice: e.target.value }))} />
                        <input className="rounded-lg border border-[#d7e3db] p-2 text-sm" type="number" min={1} value={editForm.distanceKm} onChange={(e) => setEditForm((p) => ({ ...p, distanceKm: e.target.value }))} />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Button type="button" className="h-9 px-2 text-xs" onClick={() => void saveEdit()} disabled={isActioning}>Save</Button>
                        <Button type="button" variant="outline" className="h-9 px-2 text-xs" onClick={cancelEdit} disabled={isActioning}>Cancel</Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[12px] font-semibold leading-4 text-slate-900">{route.origin} - {route.destination}</p>
                          <p className="mt-0.5 text-[9px] leading-3.5 text-[var(--muted)]">Created {new Date(route.createdAt).toLocaleDateString()}</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[8px] font-semibold text-slate-700">{route.status}</span>
                      </div>
                      <div className="mt-1.5 grid grid-cols-2 gap-1.5 text-xs">
                        <div className="rounded-md bg-white px-2 py-1">
                          <p className="text-[8px] uppercase tracking-wide text-[var(--muted)]">Price</p>
                          <p className="mt-0.5 text-[15px] font-semibold leading-5 text-slate-900">RWF {route.basePrice.toLocaleString()}</p>
                        </div>
                        <div className="rounded-md bg-white px-2 py-1">
                          <p className="text-[8px] uppercase tracking-wide text-[var(--muted)]">Distance</p>
                          <p className="mt-0.5 text-[15px] font-semibold leading-5 text-slate-900">{route.distanceKm} km</p>
                        </div>
                      </div>
                      <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                        <Button type="button" variant="outline" className="h-9 px-2 text-xs" onClick={() => startEdit(route)} disabled={isActioning}>Edit</Button>
                        <Button type="button" variant="outline" className="h-9 px-2 text-xs" onClick={() => void toggleRouteStatus(route)} disabled={isActioning}>{route.status === "INACTIVE" ? "Activate" : "Deactivate"}</Button>
                        <Button type="button" variant="outline" className="h-9 border-red-200 px-2 text-xs text-red-700 hover:bg-red-50" onClick={() => void deleteRoute(route.id)} disabled={isActioning}>Delete</Button>
                      </div>
                    </>
                  )}
                </div>
              ))}
              {filteredRoutes.length === 0 && <p className="rounded-xl border border-[#e2ece7] px-3 py-4 text-center text-sm text-[var(--muted)]">No routes found for this date range.</p>}
            </div>

            <div className="mt-3 hidden overflow-x-auto md:block">
              <table className="min-w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                  <tr><th className="px-2 py-2">Route</th><th className="px-2 py-2">Price</th><th className="px-2 py-2">Distance</th><th className="px-2 py-2">Status</th><th className="px-2 py-2">Created</th><th className="px-2 py-2">Actions</th></tr>
                </thead>
                <tbody>
                  {filteredRoutes.map((route) => (
                    <tr key={route.id} className="border-t border-[#ecf3ef]">
                      <td className="px-2 py-2">
                        {editingId === route.id ? (
                          <div className="grid gap-1">
                            <input className="rounded border border-[#d7e3db] p-1.5" value={editForm.origin} onChange={(e) => setEditForm((p) => ({ ...p, origin: e.target.value }))} />
                            <input className="rounded border border-[#d7e3db] p-1.5" value={editForm.destination} onChange={(e) => setEditForm((p) => ({ ...p, destination: e.target.value }))} />
                          </div>
                        ) : (
                          `${route.origin} - ${route.destination}`
                        )}
                      </td>
                      <td className="px-2 py-2">
                        {editingId === route.id ? (
                          <input className="w-28 rounded border border-[#d7e3db] p-1.5" type="number" min={1} value={editForm.basePrice} onChange={(e) => setEditForm((p) => ({ ...p, basePrice: e.target.value }))} />
                        ) : (
                          `RWF ${route.basePrice.toLocaleString()}`
                        )}
                      </td>
                      <td className="px-2 py-2">
                        {editingId === route.id ? (
                          <input className="w-24 rounded border border-[#d7e3db] p-1.5" type="number" min={1} value={editForm.distanceKm} onChange={(e) => setEditForm((p) => ({ ...p, distanceKm: e.target.value }))} />
                        ) : (
                          `${route.distanceKm} km`
                        )}
                      </td>
                      <td className="px-2 py-2">{route.status}</td>
                      <td className="px-2 py-2 text-xs text-[var(--muted)]">{new Date(route.createdAt).toLocaleDateString()}</td>
                      <td className="px-2 py-2">
                        <div className="flex flex-wrap gap-1.5">
                          {editingId === route.id ? (
                            <>
                              <Button type="button" className="px-2 py-1 text-xs" onClick={() => void saveEdit()} disabled={isActioning}>Save</Button>
                              <Button type="button" variant="outline" className="px-2 py-1 text-xs" onClick={cancelEdit} disabled={isActioning}>Cancel</Button>
                            </>
                          ) : (
                            <>
                              <Button type="button" variant="outline" className="px-2 py-1 text-xs" onClick={() => startEdit(route)} disabled={isActioning}>Edit</Button>
                              <Button type="button" variant="outline" className="px-2 py-1 text-xs" onClick={() => void toggleRouteStatus(route)} disabled={isActioning}>{route.status === "INACTIVE" ? "Activate" : "Deactivate"}</Button>
                              <Button type="button" variant="outline" className="border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50" onClick={() => void deleteRoute(route.id)} disabled={isActioning}>Delete</Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredRoutes.length === 0 && <tr><td colSpan={6} className="px-2 py-4 text-center text-[var(--muted)]">No routes found for this date range.</td></tr>}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      {showForm && (
        <div className="fixed inset-0 z-40">
          <div className="absolute inset-0 bg-transparent" onClick={() => setShowForm(false)} />
          <div className="absolute right-0 top-20 h-[calc(100%-5rem)] w-full max-w-xl overflow-y-auto rounded-l-2xl border border-[var(--border)] bg-[var(--card)] shadow-xl sm:right-4 sm:top-24 sm:h-[calc(100%-6.5rem)]" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 sm:p-5">
              <Card className="p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold sm:text-lg">Create Route</h3>
                  <Button type="button" variant="outline" className="px-3 py-1.5 text-xs sm:text-sm" onClick={() => setShowForm(false)}>Close</Button>
                </div>
                <form className="mt-3 grid gap-2" onSubmit={handleCreate}>
                  <input className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" placeholder="Origin" value={form.origin} onChange={(e) => setForm((p) => ({ ...p, origin: e.target.value }))} required />
                  <input className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" placeholder="Destination" value={form.destination} onChange={(e) => setForm((p) => ({ ...p, destination: e.target.value }))} required />
                  <input className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" type="number" min={1} placeholder="Base Price" value={form.basePrice} onChange={(e) => setForm((p) => ({ ...p, basePrice: e.target.value }))} required />
                  <input className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" type="number" min={1} placeholder="Distance (KM)" value={form.distanceKm} onChange={(e) => setForm((p) => ({ ...p, distanceKm: e.target.value }))} required />
                  <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving..." : "Save Route"}</Button>
                </form>
              </Card>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}







