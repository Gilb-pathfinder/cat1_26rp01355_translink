import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";

type DatePreset = "Today" | "Yesterday" | "Last 7 days" | "This month" | "Last month" | "Custom range";
type AgencyOption = { id: string; agencyName?: string | null; name: string };
type RouteOption = { id: string; origin: string; destination: string; basePrice: number; status?: string; agencyId: string };
type BusOption = { id: string; plateNumber: string; model: string; capacity: number; agencyId: string };
type TripRow = {
  id: string;
  departureAt: string;
  arrivalAt: string;
  price: number;
  seatCapacity: number;
  status: string;
  agency: { id: string; agencyName?: string | null; name: string };
  route: { id: string; agencyId: string; origin: string; destination: string; basePrice: number; status?: string };
  bus: { id: string; agencyId: string; plateNumber: string; model: string; capacity: number };
};

type TripForm = {
  agencyId: string;
  routeId: string;
  busId: string;
  departureAt: string;
  arrivalAt: string;
  price: string;
  seatCapacity: string;
  status: string;
};

const datePresets: DatePreset[] = ["Today", "Yesterday", "Last 7 days", "This month", "Last month", "Custom range"];

const initialForm: TripForm = {
  agencyId: "",
  routeId: "",
  busId: "",
  departureAt: "",
  arrivalAt: "",
  price: "",
  seatCapacity: "",
  status: "SCHEDULED"
};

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

const toDatetimeLocal = (value: string) => {
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};

const toForm = (trip: TripRow): TripForm => ({
  agencyId: trip.agency.id,
  routeId: trip.route.id,
  busId: trip.bus.id,
  departureAt: toDatetimeLocal(trip.departureAt),
  arrivalAt: toDatetimeLocal(trip.arrivalAt),
  price: String(trip.price),
  seatCapacity: String(trip.seatCapacity),
  status: trip.status
});

export default function AdminTripsPage() {
  const defaultRange = getPresetValues("This month");
  const [trips, setTrips] = useState<TripRow[]>([]);
  const [agencies, setAgencies] = useState<AgencyOption[]>([]);
  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [buses, setBuses] = useState<BusOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingTripId, setEditingTripId] = useState<string | null>(null);
  const [confirmTrip, setConfirmTrip] = useState<TripRow | null>(null);
  const [form, setForm] = useState<TripForm>(initialForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedPreset, setSelectedPreset] = useState<DatePreset>("This month");
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);

  const isEditing = Boolean(editingTripId);
  const activeFrom = fromDate ? startOfDay(fromDate) : null;
  const activeTo = toDate ? endOfDay(toDate) : null;
  const filteredRoutes = useMemo(() => routes.filter((route) => route.agencyId === form.agencyId && route.status !== "INACTIVE"), [routes, form.agencyId]);
  const filteredBuses = useMemo(() => buses.filter((bus) => bus.agencyId === form.agencyId), [buses, form.agencyId]);
  const canSubmit = Boolean(form.agencyId && form.routeId && form.busId && form.departureAt && form.arrivalAt && form.price && form.seatCapacity);
  const filteredTrips = useMemo(() => {
    if (!activeFrom || !activeTo) return trips;
    return trips.filter((trip) => {
      const departureAt = new Date(trip.departureAt);
      return departureAt >= activeFrom && departureAt <= activeTo;
    });
  }, [activeFrom, activeTo, trips]);

  const resetFormState = () => {
    setForm(initialForm);
    setEditingTripId(null);
    setShowForm(false);
  };

  const loadData = async () => {
    setIsLoading(true);
    setError("");
    try {
      const [tripsRes, agenciesRes, routesRes, busesRes] = await Promise.all([
        api.get<TripRow[]>("/admin/trips"),
        api.get<AgencyOption[]>("/admin/agencies"),
        api.get<RouteOption[]>("/admin/routes"),
        api.get<BusOption[]>("/admin/buses")
      ]);
      setTrips(tripsRes.data);
      setAgencies(agenciesRes.data);
      setRoutes(routesRes.data);
      setBuses(busesRes.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load trips data.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  useEffect(() => {
    if (!error && !success) return;
    const timeout = window.setTimeout(() => {
      setError("");
      setSuccess("");
    }, 3500);
    return () => window.clearTimeout(timeout);
  }, [error, success]);

  const openCreateForm = () => {
    setError("");
    setSuccess("");
    setForm(initialForm);
    setEditingTripId(null);
    setShowForm(true);
  };

  const openEditForm = (trip: TripRow) => {
    setError("");
    setSuccess("");
    setForm(toForm(trip));
    setEditingTripId(trip.id);
    setShowForm(true);
  };

  const handleAgencyChange = (agencyId: string) => {
    setForm((prev) => ({ ...prev, agencyId, routeId: "", busId: "", price: "", seatCapacity: "" }));
  };

  const handleRouteChange = (routeId: string) => {
    const selectedRoute = routes.find((route) => route.id === routeId);
    setForm((prev) => ({ ...prev, routeId, price: selectedRoute ? String(selectedRoute.basePrice) : "" }));
  };

  const handleBusChange = (busId: string) => {
    const selectedBus = buses.find((bus) => bus.id === busId);
    setForm((prev) => ({ ...prev, busId, seatCapacity: selectedBus ? String(selectedBus.capacity) : "" }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");
    setSuccess("");
    try {
      const payload = {
        agencyId: form.agencyId,
        routeId: form.routeId,
        busId: form.busId,
        departureAt: new Date(form.departureAt).toISOString(),
        arrivalAt: new Date(form.arrivalAt).toISOString(),
        price: Number(form.price),
        seatCapacity: Number(form.seatCapacity),
        status: form.status
      };

      if (editingTripId) {
        await api.patch(`/admin/trips/${editingTripId}`, payload);
        setSuccess("Trip updated successfully.");
      } else {
        await api.post("/admin/trips", payload);
        setSuccess("Trip created successfully.");
      }

      resetFormState();
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.message || `Failed to ${editingTripId ? "update" : "create"} trip.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmTrip) return;
    setIsDeleting(true);
    setError("");
    setSuccess("");
    try {
      await api.delete(`/admin/trips/${confirmTrip.id}`);
      setSuccess("Trip deleted.");
      setConfirmTrip(null);
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to delete trip.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {(error || success) && (
        <div className="pointer-events-none fixed right-4 top-4 z-[70] w-full max-w-sm">
          <div className={`pointer-events-auto rounded-2xl border px-4 py-3 shadow-lg backdrop-blur-sm ${error ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-medium">{error || success}</p>
              <button type="button" className="text-xs font-semibold uppercase tracking-wide opacity-70 transition hover:opacity-100" onClick={() => { setError(""); setSuccess(""); }}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">Trip Management</h2>
          <p className="text-sm text-[var(--muted)]">Create, edit, and delete trips across all agencies.</p>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-row sm:items-center">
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
          <Button type="button" onClick={openCreateForm}>Create Trip</Button>
        </div>
      </div>

      <Card>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">Registered Trips</h3>
          <span className="text-sm text-[var(--muted)]">{filteredTrips.length} total</span>
        </div>
        {isLoading ? (
          <p className="mt-3 text-sm text-[var(--muted)]">Loading trips...</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-2 py-2">Agency</th>
                  <th className="px-2 py-2">Route</th>
                  <th className="px-2 py-2">Bus</th>
                  <th className="px-2 py-2">Departure</th>
                  <th className="px-2 py-2">Price</th>
                  <th className="px-2 py-2">Seats</th>
                  <th className="px-2 py-2">Status</th>
                  <th className="px-2 py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTrips.map((trip) => (
                  <tr key={trip.id} className="border-t border-[#ecf3ef]">
                    <td className="px-2 py-2">{trip.agency.agencyName || trip.agency.name}</td>
                    <td className="px-2 py-2">{trip.route.origin} - {trip.route.destination}</td>
                    <td className="px-2 py-2">{trip.bus.plateNumber}</td>
                    <td className="px-2 py-2 text-xs">{new Date(trip.departureAt).toLocaleString()}</td>
                    <td className="px-2 py-2">RWF {trip.price.toLocaleString()}</td>
                    <td className="px-2 py-2">{trip.seatCapacity}</td>
                    <td className="px-2 py-2"><span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{trip.status}</span></td>
                    <td className="px-2 py-2">
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" variant="outline" className="px-3 py-1.5 text-xs" onClick={() => openEditForm(trip)}>Edit</Button>
                        <Button type="button" variant="outline" className="border-red-200 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50" onClick={() => setConfirmTrip(trip)}>Delete</Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredTrips.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-2 py-4 text-center text-[var(--muted)]">No trips found for this date range.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {showForm && (
        <div className="fixed inset-0 z-40">
          <div className="absolute inset-0 bg-transparent" onClick={resetFormState} />
          <div className="absolute right-0 top-20 h-[calc(100%-5rem)] w-full max-w-xl overflow-y-auto rounded-l-2xl border border-[var(--border)] bg-[var(--card)] shadow-xl sm:right-4 sm:top-24 sm:h-[calc(100%-6.5rem)]" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 sm:p-5">
              <Card className="p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold sm:text-lg">{isEditing ? "Edit Trip" : "Create Trip"}</h3>
                  <Button type="button" variant="outline" className="px-3 py-1.5 text-xs sm:text-sm" onClick={resetFormState}>Close</Button>
                </div>
                <form className="mt-3 grid gap-2" onSubmit={handleSubmit}>
                  <select className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" value={form.agencyId} onChange={(e) => handleAgencyChange(e.target.value)} required>
                    <option value="">Select Agency</option>
                    {agencies.map((agency) => (
                      <option key={agency.id} value={agency.id}>{agency.agencyName || agency.name}</option>
                    ))}
                  </select>
                  <select className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" value={form.routeId} onChange={(e) => handleRouteChange(e.target.value)} required>
                    <option value="">Select Route</option>
                    {filteredRoutes.map((route) => (
                      <option key={route.id} value={route.id}>{route.origin} - {route.destination}</option>
                    ))}
                  </select>
                  <select className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" value={form.busId} onChange={(e) => handleBusChange(e.target.value)} required>
                    <option value="">Select Bus</option>
                    {filteredBuses.map((bus) => (
                      <option key={bus.id} value={bus.id}>{bus.plateNumber} ({bus.model}) - {bus.capacity} seats</option>
                    ))}
                  </select>
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" type="datetime-local" value={form.departureAt} onChange={(e) => setForm((prev) => ({ ...prev, departureAt: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" type="datetime-local" value={form.arrivalAt} onChange={(e) => setForm((prev) => ({ ...prev, arrivalAt: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" type="number" min={1} placeholder="Price" value={form.price} onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" type="number" min={1} placeholder="Seat Capacity" value={form.seatCapacity} onChange={(e) => setForm((prev) => ({ ...prev, seatCapacity: e.target.value }))} required />
                  <select className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" value={form.status} onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}>
                    <option value="SCHEDULED">Scheduled</option>
                    <option value="DELAYED">Delayed</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                  <Button type="submit" disabled={isSubmitting || !canSubmit}>{isSubmitting ? (isEditing ? "Saving..." : "Creating...") : isEditing ? "Save Changes" : "Create Trip"}</Button>
                </form>
              </Card>
            </div>
          </div>
        </div>
      )}

      {confirmTrip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/20 px-4">
          <div className="w-full max-w-md rounded-[28px] border border-red-200 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-xl text-red-600">!</div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-600">Danger Zone</p>
                <h3 className="mt-1 text-xl font-extrabold text-slate-900">Delete trip?</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">You are about to delete the trip <span className="font-semibold text-slate-900">{confirmTrip.route.origin} - {confirmTrip.route.destination}</span>.</p>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <Button type="button" variant="outline" className="px-4 py-2" onClick={() => setConfirmTrip(null)} disabled={isDeleting}>Cancel</Button>
              <Button type="button" className="bg-red-600 px-4 py-2 text-white hover:bg-red-700" onClick={handleDelete} disabled={isDeleting}>{isDeleting ? "Deleting..." : "Delete Trip"}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

