import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";

type PassengerRow = {
  bookingId: string;
  bookingRef: string;
  passengerName: string;
  passengerPhone: string;
  passengerEmail?: string | null;
  status: string;
  seatNumber: string;
  route: string;
  departureAt: string;
  createdAt: string;
};

export default function AgencyPassengersPage() {
  const [passengers, setPassengers] = useState<PassengerRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const loadPassengers = async (showLoader = true) => {
    if (showLoader) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }
    setError("");
    try {
      const response = await api.get<PassengerRow[]>("/agency/passengers");
      setPassengers(response.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load passengers.");
    } finally {
      if (showLoader) {
        setIsLoading(false);
      } else {
        setIsRefreshing(false);
      }
    }
  };

  useEffect(() => {
    void loadPassengers(true);
  }, []);

  const statuses = Array.from(new Set(passengers.map((row) => row.status))).sort();
  const filtered = passengers.filter((row) => {
    const statusMatches = statusFilter === "ALL" || row.status === statusFilter;
    if (!statusMatches) {
      return false;
    }
    const q = query.trim().toLowerCase();
    if (!q) {
      return true;
    }
    return (
      row.passengerName.toLowerCase().includes(q) ||
      row.passengerPhone.toLowerCase().includes(q) ||
      row.route.toLowerCase().includes(q) ||
      row.bookingRef.toLowerCase().includes(q) ||
      row.seatNumber.toLowerCase().includes(q)
    );
  });

  const paidCount = passengers.filter((row) => row.status === "PAID").length;
  const usedCount = passengers.filter((row) => row.status === "USED").length;
  const today = new Date();
  const todaysDepartures = passengers.filter((row) => {
    const departure = new Date(row.departureAt);
    return (
      departure.getFullYear() === today.getFullYear() &&
      departure.getMonth() === today.getMonth() &&
      departure.getDate() === today.getDate()
    );
  }).length;

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">Passenger Manifest</h2>
          <p className="text-sm text-[var(--muted)]">Passengers with bookings for your agency trips.</p>
        </div>
        <Button type="button" variant="outline" onClick={() => void loadPassengers(false)} disabled={isRefreshing}>
          {isRefreshing ? "Refreshing..." : "Refresh"}
        </Button>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="grid grid-cols-3 gap-2">
        <Card className="p-3">
          <p className="text-[10px] uppercase tracking-wide text-[var(--muted)]">Total Passengers</p>
          <p className="mt-1 text-xl font-extrabold text-slate-900">{passengers.length}</p>
        </Card>
        <Card className="p-3">
          <p className="text-[10px] uppercase tracking-wide text-[var(--muted)]">Paid / Boarded</p>
          <p className="mt-1 text-xl font-extrabold text-slate-900">{paidCount} / {usedCount}</p>
        </Card>
        <Card className="p-3">
          <p className="text-[10px] uppercase tracking-wide text-[var(--muted)]">Departing Today</p>
          <p className="mt-1 text-xl font-extrabold text-slate-900">{todaysDepartures}</p>
        </Card>
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-bold">Passengers</h3>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <input
              className="w-full min-w-[220px] flex-1 rounded-lg border border-[#d7e3db] bg-white px-3 py-2 text-sm sm:w-64"
              placeholder="Search passenger, phone, route, seat..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select
              className="rounded-lg border border-[#d7e3db] bg-white px-3 py-2 text-sm"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All statuses</option>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            <span className="text-sm text-[var(--muted)]">{filtered.length} shown</span>
          </div>
        </div>

        {isLoading ? (
          <p className="mt-3 text-sm text-[var(--muted)]">Loading passengers...</p>
        ) : filtered.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--muted)]">
            {passengers.length === 0 ? "No passengers yet for your agency trips." : "No passengers match your filters."}
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-[10px] uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-2 py-2">Passenger</th>
                  <th className="px-2 py-2">Phone</th>
                  <th className="px-2 py-2">Route</th>
                  <th className="px-2 py-2">Seat</th>
                  <th className="px-2 py-2">Booking Ref</th>
                  <th className="px-2 py-2">Status</th>
                  <th className="px-2 py-2">Departure</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.bookingId} className="border-t border-[#ecf3ef]">
                    <td className="px-2 py-2">
                      <p className="font-semibold text-slate-800">{row.passengerName}</p>
                      <p className="text-xs text-[var(--muted)]">{row.passengerEmail || "-"}</p>
                    </td>
                    <td className="px-2 py-2">{row.passengerPhone}</td>
                    <td className="px-2 py-2">{row.route}</td>
                    <td className="px-2 py-2">{row.seatNumber}</td>
                    <td className="px-2 py-2">{row.bookingRef}</td>
                    <td className="px-2 py-2">
                      <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{row.status}</span>
                    </td>
                    <td className="px-2 py-2 text-xs">{new Date(row.departureAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}


