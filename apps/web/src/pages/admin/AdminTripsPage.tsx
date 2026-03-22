import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { api } from "@/services/api";

type DatePreset = "Today" | "Yesterday" | "Last 7 days" | "This month" | "Last month" | "Custom range";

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

const startOfDay = (value: string) => new Date(`${value}T00:00:00`);
const endOfDay = (value: string) => new Date(`${value}T23:59:59.999`);

export default function AdminTripsPage() {
  const defaultRange = getPresetValues("This month");
  const [trips, setTrips] = useState<TripRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [selectedPreset, setSelectedPreset] = useState<DatePreset>("This month");
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      setError("");
      try {
        const tripsRes = await api.get<TripRow[]>("/admin/trips");
        setTrips(tripsRes.data);
      } catch (err: any) {
        setError(err?.response?.data?.message || "Failed to load trips data.");
      } finally {
        setIsLoading(false);
      }
    };

    void loadData();
  }, []);

  const activeFrom = fromDate ? startOfDay(fromDate) : null;
  const activeTo = toDate ? endOfDay(toDate) : null;

  const filteredTrips = useMemo(() => {
    if (!activeFrom || !activeTo) return trips;
    return trips.filter((trip) => {
      const departureAt = new Date(trip.departureAt);
      return departureAt >= activeFrom && departureAt <= activeTo;
    });
  }, [activeFrom, activeTo, trips]);

  useEffect(() => {
    setPage(1);
  }, [fromDate, toDate, selectedPreset, trips.length]);

  const totalPages = Math.max(1, Math.ceil(filteredTrips.length / rowsPerPage));
  const safePage = Math.min(page, totalPages);
  const paginatedTrips = useMemo(() => {
    const start = (safePage - 1) * rowsPerPage;
    return filteredTrips.slice(start, start + rowsPerPage);
  }, [filteredTrips, rowsPerPage, safePage]);
  const pageStart = filteredTrips.length === 0 ? 0 : (safePage - 1) * rowsPerPage + 1;
  const pageEnd = filteredTrips.length === 0 ? 0 : Math.min(safePage * rowsPerPage, filteredTrips.length);

  return (
    <div className="space-y-5">
      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">Trip Management</h2>
          <p className="text-sm text-[var(--muted)]">Monitor scheduled trips across all agencies.</p>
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
                </tr>
              </thead>
              <tbody>
                {paginatedTrips.map((trip) => (
                  <tr key={trip.id} className="border-t border-[#ecf3ef]">
                    <td className="px-2 py-2">{trip.agency.agencyName || trip.agency.name}</td>
                    <td className="px-2 py-2">{trip.route.origin} - {trip.route.destination}</td>
                    <td className="px-2 py-2">{trip.bus.plateNumber}</td>
                    <td className="px-2 py-2 text-xs">{new Date(trip.departureAt).toLocaleString()}</td>
                    <td className="px-2 py-2">RWF {trip.price.toLocaleString()}</td>
                    <td className="px-2 py-2">{trip.seatCapacity}</td>
                    <td className="px-2 py-2"><span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{trip.status}</span></td>
                  </tr>
                ))}
                {paginatedTrips.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-2 py-4 text-center text-[var(--muted)]">No trips found for this date range.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-4 flex flex-col gap-3 border-t border-[#ecf3ef] pt-4 text-sm text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between">
          <div>
            Showing {pageStart} to {pageEnd} of {filteredTrips.length}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2">
              <span>Rows per page</span>
              <select
                value={rowsPerPage}
                onChange={(e) => {
                  setRowsPerPage(Number(e.target.value));
                  setPage(1);
                }}
                className="rounded-md border border-[#d7e3db] bg-white px-2 py-1.5 text-sm text-slate-700 outline-none"
              >
                {[5, 10, 20, 50].map((size) => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
            </label>
            <span>Page {safePage} of {totalPages}</span>
            <button type="button" className="rounded-md border border-[#d7e3db] px-3 py-1.5 text-slate-700 disabled:opacity-40" onClick={() => setPage(1)} disabled={safePage === 1}>First</button>
            <button type="button" className="rounded-md border border-[#d7e3db] px-3 py-1.5 text-slate-700 disabled:opacity-40" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={safePage === 1}>Prev</button>
            <button type="button" className="rounded-md border border-[#d7e3db] px-3 py-1.5 text-slate-700 disabled:opacity-40" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={safePage === totalPages}>Next</button>
            <button type="button" className="rounded-md border border-[#d7e3db] px-3 py-1.5 text-slate-700 disabled:opacity-40" onClick={() => setPage(totalPages)} disabled={safePage === totalPages}>Last</button>
          </div>
        </div>
      </Card>
    </div>
  );
}
