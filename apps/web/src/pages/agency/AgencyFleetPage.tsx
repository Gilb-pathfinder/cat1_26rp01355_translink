import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";

type DatePreset = "Today" | "Yesterday" | "Last 7 days" | "This month" | "Last month" | "Custom range";

type BusRow = {
  id: string;
  plateNumber: string;
  model: string;
  capacity: number;
  driverName: string;
  createdAt: string;
};

type DriverOption = {
  id: string;
  fullName: string;
  status: string;
};

type BusForm = {
  plateNumber: string;
  model: string;
  capacity: string;
  driverId: string;
};

const datePresets: DatePreset[] = ["Today", "Yesterday", "Last 7 days", "This month", "Last month", "Custom range"];
const initialForm: BusForm = { plateNumber: "", model: "", capacity: "", driverId: "" };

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

export default function AgencyFleetPage() {
  const defaultRange = getPresetValues("This month");
  const [buses, setBuses] = useState<BusRow[]>([]);
  const [drivers, setDrivers] = useState<DriverOption[]>([]);
  const [form, setForm] = useState<BusForm>(initialForm);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isActioning, setIsActioning] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<BusForm>(initialForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedPreset, setSelectedPreset] = useState<DatePreset>("This month");
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);

  const activeFrom = fromDate ? startOfDay(fromDate) : null;
  const activeTo = toDate ? endOfDay(toDate) : null;

  const loadBuses = async () => {
    setIsLoading(true);
    setError("");
    try {
      const [busesRes, driversRes] = await Promise.all([
        api.get<BusRow[]>("/agency/buses"),
        api.get<DriverOption[]>("/agency/drivers")
      ]);
      setBuses(busesRes.data);
      setDrivers(driversRes.data.filter((driver) => driver.status === "ACTIVE"));
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load buses.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadBuses();
  }, []);

  const filteredBuses = useMemo(() => {
    if (!activeFrom || !activeTo) return buses;
    return buses.filter((bus) => {
      const createdAt = new Date(bus.createdAt);
      return createdAt >= activeFrom && createdAt <= activeTo;
    });
  }, [activeFrom, activeTo, buses]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await api.post("/agency/buses", {
        plateNumber: form.plateNumber,
        model: form.model,
        capacity: Number(form.capacity),
        driverId: form.driverId
      });
      setForm(initialForm);
      setShowForm(false);
      setSuccess("Bus added.");
      await loadBuses();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to add bus.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const startEdit = (bus: BusRow) => {
    setEditingId(bus.id);
    const matchedDriver = drivers.find((driver) => driver.fullName === bus.driverName);
    setEditForm({
      plateNumber: bus.plateNumber,
      model: bus.model,
      capacity: String(bus.capacity),
      driverId: matchedDriver?.id || ""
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
      await api.patch(`/agency/buses/${editingId}`, {
        plateNumber: editForm.plateNumber,
        model: editForm.model,
        capacity: Number(editForm.capacity),
        driverId: editForm.driverId || undefined
      });
      setSuccess("Bus updated.");
      cancelEdit();
      await loadBuses();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to update bus.");
    } finally {
      setIsActioning(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">Bus Management</h2>
          <p className="text-sm text-[var(--muted)]">Manage buses and assigned drivers in one place.</p>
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
          <Button type="button" className="h-10 px-2 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm" onClick={() => setShowForm(true)}>Add Bus</Button>
        </div>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {success && <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">{success}</p>}

      <Card>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-bold">Managed Buses</h3>
          <span className="text-sm text-[var(--muted)]">{filteredBuses.length} total</span>
        </div>
        {isLoading ? (
          <p className="mt-3 text-sm text-[var(--muted)]">Loading buses...</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-2 py-2">Plate</th>
                  <th className="px-2 py-2">Model</th>
                  <th className="px-2 py-2">Capacity</th>
                  <th className="px-2 py-2">Driver</th>
                  <th className="px-2 py-2">Created</th>
                  <th className="px-2 py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredBuses.map((bus) => (
                  <tr key={bus.id} className="border-t border-[#ecf3ef]">
                    <td className="px-2 py-2 font-semibold text-slate-800">
                      {editingId === bus.id ? (
                        <input
                          className="w-32 rounded border border-[#d7e3db] p-1.5"
                          value={editForm.plateNumber}
                          onChange={(e) => setEditForm((p) => ({ ...p, plateNumber: e.target.value }))}
                        />
                      ) : (
                        bus.plateNumber
                      )}
                    </td>
                    <td className="px-2 py-2">
                      {editingId === bus.id ? (
                        <input
                          className="w-36 rounded border border-[#d7e3db] p-1.5"
                          value={editForm.model}
                          onChange={(e) => setEditForm((p) => ({ ...p, model: e.target.value }))}
                        />
                      ) : (
                        bus.model
                      )}
                    </td>
                    <td className="px-2 py-2">
                      {editingId === bus.id ? (
                        <input
                          className="w-24 rounded border border-[#d7e3db] p-1.5"
                          type="number"
                          min={1}
                          value={editForm.capacity}
                          onChange={(e) => setEditForm((p) => ({ ...p, capacity: e.target.value }))}
                        />
                      ) : (
                        bus.capacity
                      )}
                    </td>
                    <td className="px-2 py-2">
                      {editingId === bus.id ? (
                        <select
                          className="rounded border border-[#d7e3db] p-1.5"
                          value={editForm.driverId}
                          onChange={(e) => setEditForm((p) => ({ ...p, driverId: e.target.value }))}
                        >
                          <option value="">Select Driver</option>
                          {drivers.map((driver) => (
                            <option key={driver.id} value={driver.id}>{driver.fullName}</option>
                          ))}
                        </select>
                      ) : (
                        bus.driverName
                      )}
                    </td>
                    <td className="px-2 py-2 text-xs text-[var(--muted)]">{new Date(bus.createdAt).toLocaleDateString()}</td>
                    <td className="px-2 py-2">
                      <div className="flex flex-wrap gap-1.5">
                        {editingId === bus.id ? (
                          <>
                            <Button type="button" className="px-2 py-1 text-xs" onClick={() => void saveEdit()} disabled={isActioning}>
                              Save
                            </Button>
                            <Button type="button" variant="outline" className="px-2 py-1 text-xs" onClick={cancelEdit} disabled={isActioning}>
                              Cancel
                            </Button>
                          </>
                        ) : (
                          <Button type="button" variant="outline" className="px-2 py-1 text-xs" onClick={() => startEdit(bus)} disabled={isActioning}>
                            Edit
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredBuses.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-2 py-4 text-center text-[var(--muted)]">
                      No buses found for this date range.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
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
                  <h3 className="text-base font-bold sm:text-lg">Add Bus</h3>
                  <Button type="button" variant="outline" className="px-3 py-1.5 text-xs sm:text-sm" onClick={() => setShowForm(false)}>
                    Close
                  </Button>
                </div>
                <form className="mt-3 grid gap-2" onSubmit={handleCreate}>
                  <input className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" placeholder="Plate Number" value={form.plateNumber} onChange={(e) => setForm((p) => ({ ...p, plateNumber: e.target.value }))} required />
                  <input className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" placeholder="Model" value={form.model} onChange={(e) => setForm((p) => ({ ...p, model: e.target.value }))} required />
                  <input className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" type="number" min={1} placeholder="Capacity" value={form.capacity} onChange={(e) => setForm((p) => ({ ...p, capacity: e.target.value }))} required />
                  <select className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" value={form.driverId} onChange={(e) => setForm((p) => ({ ...p, driverId: e.target.value }))} required>
                    <option value="">Assign Driver</option>
                    {drivers.map((driver) => (
                      <option key={driver.id} value={driver.id}>{driver.fullName}</option>
                    ))}
                  </select>
                  {drivers.length === 0 && <p className="text-xs text-amber-700">No active drivers found. Add driver first in Drivers module.</p>}
                  <Button type="submit" disabled={isSubmitting || drivers.length === 0 || !form.driverId}>{isSubmitting ? "Saving..." : "Save Bus"}</Button>
                </form>
              </Card>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


