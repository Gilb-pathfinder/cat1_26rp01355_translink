import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";

type DatePreset = "Today" | "Yesterday" | "Last 7 days" | "This month" | "Last month" | "Custom range";

type RouteOption = { id: string; origin: string; destination: string; basePrice: number; status?: string };
type BusOption = { id: string; plateNumber: string; model: string; capacity: number };
type ScheduleRow = {
  id: string;
  departureAt: string;
  arrivalAt: string;
  price: number;
  seatCapacity: number;
  status: string;
  route: { origin: string; destination: string };
  bus: { plateNumber: string; model: string };
};

type EditScheduleForm = {
  departureAt: string;
  arrivalAt: string;
  price: string;
  status: string;
};

type ScheduleForm = {
  routeId: string;
  busId: string;
  departureAt: string;
  price: string;
  seatCapacity: string;
  status: string;
};

const datePresets: DatePreset[] = ["Today", "Yesterday", "Last 7 days", "This month", "Last month", "Custom range"];

const toLocalDatetimeInputValue = (date: Date) => {
  const localDate = new Date(date);
  localDate.setSeconds(0, 0);
  localDate.setMinutes(localDate.getMinutes() - localDate.getTimezoneOffset());
  return localDate.toISOString().slice(0, 16);
};

const createInitialForm = (): ScheduleForm => ({
  routeId: "",
  busId: "",
  departureAt: toLocalDatetimeInputValue(new Date()),
  price: "",
  seatCapacity: "",
  status: "SCHEDULED"
});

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

export default function AgencySchedulesPage() {
  const defaultRange = getPresetValues("Today");
  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [buses, setBuses] = useState<BusOption[]>([]);
  const [schedules, setSchedules] = useState<ScheduleRow[]>([]);
  const [form, setForm] = useState<ScheduleForm>(() => createInitialForm());
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isActioning, setIsActioning] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditScheduleForm>({
    departureAt: "",
    arrivalAt: "",
    price: "",
    status: "SCHEDULED"
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedPreset, setSelectedPreset] = useState<DatePreset>("Today");
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);

  const canCreate = useMemo(
    () => Boolean(form.routeId && form.busId && form.departureAt && form.price && form.seatCapacity),
    [form]
  );

  const activeFrom = fromDate ? startOfDay(fromDate) : null;
  const activeTo = toDate ? endOfDay(toDate) : null;

  const loadData = async () => {
    setIsLoading(true);
    setError("");
    try {
      const [routesRes, busesRes, schedulesRes] = await Promise.all([
        api.get<RouteOption[]>("/agency/routes"),
        api.get<BusOption[]>("/agency/buses"),
        api.get<ScheduleRow[]>("/agency/schedules")
      ]);
      setRoutes(routesRes.data);
      setBuses(busesRes.data);
      setSchedules(schedulesRes.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load schedules data.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const filteredSchedules = useMemo(() => {
    if (!activeFrom || !activeTo) return schedules;
    return schedules.filter((schedule) => {
      const departureAt = new Date(schedule.departureAt);
      return departureAt >= activeFrom && departureAt <= activeTo;
    });
  }, [activeFrom, activeTo, schedules]);

  const toDatetimeLocal = (value: string) => {
    const date = new Date(value);
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
    return date.toISOString().slice(0, 16);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await api.post("/agency/schedules", {
        routeId: form.routeId,
        busId: form.busId,
        departureAt: new Date(form.departureAt).toISOString(),
        arrivalAt: new Date(form.departureAt).toISOString(),
        seatCapacity: Number(form.seatCapacity),
        status: form.status
      });
      setForm(createInitialForm());
      setShowForm(false);
      setSuccess("Schedule created.");
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to create schedule.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const startEdit = (schedule: ScheduleRow) => {
    setEditingId(schedule.id);
    setEditForm({
      departureAt: toDatetimeLocal(schedule.departureAt),
      arrivalAt: toDatetimeLocal(schedule.arrivalAt),
      price: String(schedule.price),
      status: schedule.status
    });
    setError("");
    setSuccess("");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({
      departureAt: "",
      arrivalAt: "",
      price: "",
      status: "SCHEDULED"
    });
  };

  const saveEdit = async () => {
    if (!editingId) return;
    setIsActioning(true);
    setError("");
    setSuccess("");
    try {
      await api.patch(`/agency/schedules/${editingId}`, {
        departureAt: new Date(editForm.departureAt).toISOString(),
        arrivalAt: new Date(editForm.arrivalAt).toISOString(),
        price: Number(editForm.price),
        status: editForm.status
      });
      setSuccess("Schedule updated.");
      cancelEdit();
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to update schedule.");
    } finally {
      setIsActioning(false);
    }
  };

  const updateScheduleStatus = async (schedule: ScheduleRow, nextStatus: "SCHEDULED" | "CANCELLED" | "DELAYED" | "COMPLETED") => {
    setIsActioning(true);
    setError("");
    setSuccess("");
    try {
      await api.patch(`/agency/schedules/${schedule.id}/status`, { status: nextStatus });
      setSuccess(
        nextStatus === "COMPLETED"
          ? "Schedule marked as completed."
          : nextStatus === "SCHEDULED"
            ? "Schedule activated."
            : "Schedule deactivated."
      );
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to update schedule status.");
    } finally {
      setIsActioning(false);
    }
  };

  const toggleScheduleStatus = async (schedule: ScheduleRow) => {
    const nextStatus = schedule.status === "CANCELLED" ? "SCHEDULED" : "CANCELLED";
    await updateScheduleStatus(schedule, nextStatus);
  };

  const deleteSchedule = async (scheduleId: string) => {
    const confirmed = window.confirm("Delete this schedule?");
    if (!confirmed) return;

    setIsActioning(true);
    setError("");
    setSuccess("");
    try {
      await api.delete(`/agency/schedules/${scheduleId}`);
      setSuccess("Schedule deleted.");
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to delete schedule.");
    } finally {
      setIsActioning(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">Schedules Management</h2>
          <p className="text-sm text-[var(--muted)]">Create and manage live trip schedules.</p>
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
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setSelectedPreset("Custom range");
              setFromDate(e.target.value);
            }}
            className="h-10 rounded-md border border-[#d7e3db] bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none sm:px-3 sm:py-2 sm:text-sm"
          />
          <input
            type="date"
            value={toDate}
            min={fromDate}
            onChange={(e) => {
              setSelectedPreset("Custom range");
              setToDate(e.target.value);
            }}
            className="h-10 rounded-md border border-[#d7e3db] bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none sm:px-3 sm:py-2 sm:text-sm"
          />
          <Button type="button" className="h-9 px-2 py-1 text-[11px] leading-tight sm:h-10 sm:px-4 sm:py-2 sm:text-sm" onClick={() => setShowForm(true)}>Create</Button>
        </div>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {success && <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">{success}</p>}

      <Card>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-bold">Agency Schedules</h3>
          <span className="text-sm text-[var(--muted)]">{filteredSchedules.length} total</span>
        </div>
        {isLoading ? (
          <p className="mt-3 text-sm text-[var(--muted)]">Loading schedules...</p>
        ) : (
          <>
            <div className="mt-3 space-y-3 md:hidden">
              {filteredSchedules.map((schedule) => (
                <div key={`mobile-${schedule.id}`} className="rounded-lg border border-[#e2ece7] bg-[#fbfdfc] p-2">
                  {editingId === schedule.id ? (
                    <div className="space-y-2">
                      <div className="grid gap-2">
                        <input className="rounded-lg border border-[#d7e3db] p-2 text-sm" type="datetime-local" value={editForm.departureAt} onChange={(e) => setEditForm((p) => ({ ...p, departureAt: e.target.value }))} />
                        <input className="rounded-lg border border-[#d7e3db] p-2 text-sm" type="datetime-local" value={editForm.arrivalAt} onChange={(e) => setEditForm((p) => ({ ...p, arrivalAt: e.target.value }))} />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input className="rounded-lg border border-[#d7e3db] p-2 text-sm" type="number" min={1} value={editForm.price} onChange={(e) => setEditForm((p) => ({ ...p, price: e.target.value }))} />
                        <select className="rounded-lg border border-[#d7e3db] p-2 text-sm" value={editForm.status} onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value }))}>
                          <option value="SCHEDULED">Scheduled</option>
                          <option value="DELAYED">Delayed</option>
                          <option value="CANCELLED">Cancelled</option>
                    <option value="COMPLETED">Completed</option>
                          <option value="COMPLETED">Completed</option>
                        </select>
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
                          <p className="text-[12px] font-semibold leading-4 text-slate-900">{schedule.route.origin} - {schedule.route.destination}</p>
                          <p className="mt-0.5 text-[9px] leading-3.5 text-[var(--muted)]">{schedule.bus.plateNumber} � {new Date(schedule.departureAt).toLocaleDateString()}</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[8px] font-semibold text-slate-700">{schedule.status}</span>
                      </div>
                      <div className="mt-1.5 grid grid-cols-2 gap-1.5 text-xs">
                        <div className="rounded-md bg-white px-2 py-1">
                          <p className="text-[8px] uppercase tracking-wide text-[var(--muted)]">Departure</p>
                          <p className="mt-0.5 text-[13px] font-semibold leading-4 text-slate-900">{new Date(schedule.departureAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
                        </div>

                        <div className="rounded-md bg-white px-2 py-1">
                          <p className="text-[8px] uppercase tracking-wide text-[var(--muted)]">Price</p>
                          <p className="mt-0.5 text-[13px] font-semibold leading-4 text-slate-900">RWF {schedule.price.toLocaleString()}</p>
                        </div>
                        <div className="rounded-md bg-white px-2 py-1">
                          <p className="text-[8px] uppercase tracking-wide text-[var(--muted)]">Seats</p>
                          <p className="mt-0.5 text-[13px] font-semibold leading-4 text-slate-900">{schedule.seatCapacity}</p>
                        </div>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <Button type="button" variant="outline" className="h-9 px-2 text-xs" onClick={() => startEdit(schedule)} disabled={isActioning}>Edit</Button>
                        {schedule.status !== "COMPLETED" && (
                          <Button type="button" variant="outline" className="h-9 px-2 text-xs" onClick={() => void updateScheduleStatus(schedule, "COMPLETED")} disabled={isActioning}>Complete</Button>
                        )}
                        <Button type="button" variant="outline" className="h-9 px-2 text-xs" onClick={() => void toggleScheduleStatus(schedule)} disabled={isActioning}>{schedule.status === "CANCELLED" ? "Activate" : "Deactivate"}</Button>
                        <Button type="button" variant="outline" className="h-9 border-red-200 px-2 text-xs text-red-700 hover:bg-red-50" onClick={() => void deleteSchedule(schedule.id)} disabled={isActioning}>Delete</Button>
                      </div>
                    </>
                  )}
                </div>
              ))}
              {filteredSchedules.length === 0 && <p className="rounded-xl border border-[#e2ece7] px-3 py-4 text-center text-sm text-[var(--muted)]">No schedules found for this date range.</p>}
            </div>

            <div className="mt-3 hidden overflow-x-auto md:block">
              <table className="min-w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                  <tr>
                    <th className="px-2 py-2">Route</th>
                    <th className="px-2 py-2">Bus</th>
                    <th className="px-2 py-2">Seats</th>
                    <th className="px-2 py-2">Departure</th>                    <th className="px-2 py-2">Price</th>
                    <th className="px-2 py-2">Status</th>
                    <th className="px-2 py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSchedules.map((schedule) => (
                    <tr key={schedule.id} className="border-t border-[#ecf3ef]">
                      <td className="px-2 py-2">{schedule.route.origin} - {schedule.route.destination}</td>
                      <td className="px-2 py-2">{schedule.bus.plateNumber}</td>
                      <td className="px-2 py-2">{schedule.seatCapacity}</td>
                      <td className="px-2 py-2 text-xs">
                        {editingId === schedule.id ? (
                          <input className="rounded border border-[#d7e3db] p-1.5" type="datetime-local" value={editForm.departureAt} onChange={(e) => setEditForm((p) => ({ ...p, departureAt: e.target.value }))} />
                        ) : (
                          new Date(schedule.departureAt).toLocaleString()
                        )}
                      </td>

                      <td className="px-2 py-2">
                        {editingId === schedule.id ? (
                          <input className="w-28 rounded border border-[#d7e3db] p-1.5" type="number" min={1} value={editForm.price} onChange={(e) => setEditForm((p) => ({ ...p, price: e.target.value }))} />
                        ) : (
                          `RWF ${schedule.price.toLocaleString()}`
                        )}
                      </td>
                      <td className="px-2 py-2">
                        {editingId === schedule.id ? (
                          <select className="rounded border border-[#d7e3db] p-1.5" value={editForm.status} onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value }))}>
                            <option value="SCHEDULED">Scheduled</option>
                            <option value="DELAYED">Delayed</option>
                            <option value="CANCELLED">Cancelled</option>
                    <option value="COMPLETED">Completed</option>
                          <option value="COMPLETED">Completed</option>
                          </select>
                        ) : (
                          schedule.status
                        )}
                      </td>
                      <td className="px-2 py-2">
                        <div className="flex flex-wrap gap-1.5">
                          {editingId === schedule.id ? (
                            <>
                              <Button type="button" className="px-2 py-1 text-xs" onClick={() => void saveEdit()} disabled={isActioning}>Save</Button>
                              <Button type="button" variant="outline" className="px-2 py-1 text-xs" onClick={cancelEdit} disabled={isActioning}>Cancel</Button>
                            </>
                          ) : (
                            <>
                              <Button type="button" variant="outline" className="px-2 py-1 text-xs" onClick={() => startEdit(schedule)} disabled={isActioning}>Edit</Button>
                              {schedule.status !== "COMPLETED" && (
                                <Button type="button" variant="outline" className="px-2 py-1 text-xs" onClick={() => void updateScheduleStatus(schedule, "COMPLETED")} disabled={isActioning}>Complete</Button>
                              )}
                              <Button type="button" variant="outline" className="px-2 py-1 text-xs" onClick={() => void toggleScheduleStatus(schedule)} disabled={isActioning}>{schedule.status === "CANCELLED" ? "Activate" : "Deactivate"}</Button>
                              <Button type="button" variant="outline" className="border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50" onClick={() => void deleteSchedule(schedule.id)} disabled={isActioning}>Delete</Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredSchedules.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-2 py-4 text-center text-[var(--muted)]">No schedules found for this date range.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      {showForm && (
        <div className="fixed inset-0 z-40">
          <div className="absolute inset-0 bg-transparent" onClick={() => setShowForm(false)} />
          <div
            className="absolute right-0 top-20 h-[calc(100%-5rem)] w-full max-w-xl overflow-y-auto rounded-l-2xl border border-[var(--border)] bg-[var(--card)] shadow-xl sm:right-4 sm:top-24 sm:h-[calc(100%-6.5rem)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 sm:p-5">
              <Card className="p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold sm:text-lg">Create Schedule</h3>
                  <Button type="button" variant="outline" className="px-3 py-1.5 text-xs sm:text-sm" onClick={() => setShowForm(false)}>
                    Close
                  </Button>
                </div>
                <form className="mt-3 grid gap-2" onSubmit={handleCreate}>
                  <select
                    className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm"
                    value={form.routeId}
                    onChange={(e) => {
                      const routeId = e.target.value;
                      const selectedRoute = routes.find((route) => route.id === routeId);
                      setForm((p) => ({ ...p, routeId, price: selectedRoute ? String(selectedRoute.basePrice) : p.price }));
                    }}
                    required
                  >
                    <option value="">Select Route</option>
                    {routes.filter((route) => route.status !== "INACTIVE").map((route) => (
                      <option key={route.id} value={route.id}>{route.origin} - {route.destination}</option>
                    ))}
                  </select>
                  <select
                    className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm"
                    value={form.busId}
                    onChange={(e) => {
                      const busId = e.target.value;
                      const selectedBus = buses.find((bus) => bus.id === busId);
                      setForm((p) => ({ ...p, busId, seatCapacity: selectedBus ? String(selectedBus.capacity) : "" }));
                    }}
                    required
                  >
                    <option value="">Select Bus</option>
                    {buses.map((bus) => (
                      <option key={bus.id} value={bus.id}>{bus.plateNumber} ({bus.model}) - {bus.capacity} seats</option>
                    ))}
                  </select>
                  <input
                    className="rounded-lg border border-[#d7e3db] bg-[#f3f8f5] p-2.5 text-sm text-slate-700"
                    type="number"
                    min={1}
                    placeholder="Seat capacity"
                    value={form.seatCapacity}
                    readOnly
                    required
                  />
                  <label className="grid gap-1 text-sm text-slate-700">
                    <span className="text-xs font-medium text-[var(--muted)]">Departure date + time</span>
                    <input
                      className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm"
                      type="datetime-local"
                      value={form.departureAt}
                      onChange={(e) => setForm((p) => ({ ...p, departureAt: e.target.value }))}
                      required
                    />
                  </label>

                  <input
                    className="rounded-lg border border-[#d7e3db] bg-[#f3f8f5] p-2.5 text-sm text-slate-700"
                    type="number"
                    min={1}
                    placeholder="Price"
                    value={form.price}
                    readOnly
                    required
                  />
                  <select className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}>
                    <option value="SCHEDULED">Scheduled</option>
                    <option value="DELAYED">Delayed</option>
                    <option value="CANCELLED">Cancelled</option>
                    <option value="COMPLETED">Completed</option>`r`n                    <option value="COMPLETED">Completed</option>`r`n                            <option value="COMPLETED">Completed</option>`r`n                          <option value="COMPLETED">Completed</option>
                  </select>
                  <Button type="submit" disabled={isSubmitting || !canCreate}>{isSubmitting ? "Saving..." : "Save Schedule"}</Button>
                </form>
              </Card>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}











