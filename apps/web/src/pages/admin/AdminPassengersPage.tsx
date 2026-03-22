import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronsLeft, ChevronRight, ChevronsRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";

type UserRow = {
  id: string;
  fullName: string;
  phone: string;
  email?: string | null;
  role: "PASSENGER" | "AGENCY" | "STAFF" | "ADMIN";
  isActive?: boolean;
  createdAt: string;
};

export default function AdminPassengersPage() {
  const [passengers, setPassengers] = useState<UserRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const loadPassengers = async (showLoader = true) => {
    if (showLoader) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }
    setError("");
    try {
      const response = await api.get<UserRow[]>("/admin/users");
      setPassengers(response.data.filter((user) => user.role === "PASSENGER"));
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return passengers.filter((row) => {
      const statusMatches =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" ? row.isActive !== false : row.isActive === false);

      if (!statusMatches) {
        return false;
      }

      if (!q) {
        return true;
      }

      return (
        row.fullName.toLowerCase().includes(q) ||
        row.phone.toLowerCase().includes(q) ||
        (row.email || "").toLowerCase().includes(q)
      );
    });
  }, [passengers, query, statusFilter]);

  useEffect(() => {
    setPageIndex(0);
  }, [query, statusFilter, pageSize, passengers.length]);

  const paginated = useMemo(() => {
    const start = pageIndex * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, pageIndex, pageSize]);

  const pageCount = Math.max(Math.ceil(filtered.length / pageSize), 1);
  const canPreviousPage = pageIndex > 0;
  const canNextPage = pageIndex < pageCount - 1;

  const activeCount = passengers.filter((row) => row.isActive !== false).length;
  const inactiveCount = passengers.filter((row) => row.isActive === false).length;
  const today = new Date();
  const newTodayCount = passengers.filter((row) => {
    const created = new Date(row.createdAt);
    return (
      created.getFullYear() === today.getFullYear() &&
      created.getMonth() === today.getMonth() &&
      created.getDate() === today.getDate()
    );
  }).length;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Passengers</h2>
          <p className="text-xs text-[var(--muted)]">Passenger accounts registered on the platform.</p>
        </div>
        <Button type="button" variant="outline" className="px-3 py-1.5 text-xs" onClick={() => void loadPassengers(false)} disabled={isRefreshing}>
          {isRefreshing ? "Refreshing..." : "Refresh"}
        </Button>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Card className="p-2.5">
          <p className="text-[10px] uppercase tracking-wide text-[var(--muted)]">Total</p>
          <p className="mt-0.5 text-lg font-extrabold text-slate-900">{passengers.length}</p>
        </Card>
        <Card className="p-2.5">
          <p className="text-[10px] uppercase tracking-wide text-[var(--muted)]">Active / Inactive</p>
          <p className="mt-0.5 text-lg font-extrabold text-slate-900">{activeCount} / {inactiveCount}</p>
        </Card>
        <Card className="p-2.5">
          <p className="text-[10px] uppercase tracking-wide text-[var(--muted)]">New Today</p>
          <p className="mt-0.5 text-lg font-extrabold text-slate-900">{newTodayCount}</p>
        </Card>
      </div>

      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3">
          <h3 className="text-base font-bold">Passenger Accounts</h3>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <input
              className="w-full min-w-[200px] flex-1 rounded-lg border border-[#d7e3db] bg-white px-3 py-1.5 text-xs sm:w-56"
              placeholder="Search passenger, phone, email..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select
              className="rounded-lg border border-[#d7e3db] bg-white px-3 py-1.5 text-xs"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
            <span className="text-xs text-[var(--muted)]">{filtered.length} shown</span>
          </div>
        </div>

        {isLoading ? (
          <p className="px-3.5 pb-3 text-xs text-[var(--muted)]">Loading passengers...</p>
        ) : filtered.length === 0 ? (
          <p className="px-3.5 pb-3 text-xs text-[var(--muted)]">
            {passengers.length === 0 ? "No passenger accounts found." : "No passengers match your filters."}
          </p>
        ) : (
          <>
            <div className="overflow-x-auto border-t border-[#e6eee8]">
              <table className="min-w-full text-left text-xs text-slate-700">
                <thead className="bg-[#f8fbf9] text-[10px] uppercase tracking-wide text-[var(--muted)]">
                  <tr>
                    <th className="px-2 py-1.5">Passenger</th>
                    <th className="px-2 py-1.5">Phone</th>
                    <th className="px-2 py-1.5">Email</th>
                    <th className="px-2 py-1.5">Status</th>
                    <th className="px-2 py-1.5">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((row) => (
                    <tr key={row.id} className="border-t border-[#ecf3ef]">
                      <td className="px-2 py-2 font-semibold text-slate-800">{row.fullName}</td>
                      <td className="px-2 py-2">{row.phone}</td>
                      <td className="px-2 py-2">{row.email || "-"}</td>
                      <td className="px-2 py-2">
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${row.isActive === false ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>
                          {row.isActive === false ? "INACTIVE" : "ACTIVE"}
                        </span>
                      </td>
                      <td className="px-2 py-2 text-[11px]">{new Date(row.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-2 border-t border-[#d7e3db] bg-[#f9fcfa] px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">
                Showing {filtered.length === 0 ? 0 : pageIndex * pageSize + 1} to {Math.min((pageIndex + 1) * pageSize, filtered.length)} of {filtered.length}
              </p>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <span>Rows</span>
                  <select
                    value={pageSize}
                    onChange={(e) => setPageSize(Number(e.target.value))}
                    className="h-8 rounded-md border border-[#d7e3db] bg-white px-2 text-xs text-slate-700 outline-none"
                  >
                    {[5, 10, 15, 20, 50].map((size) => (
                      <option key={size} value={size}>{size}</option>
                    ))}
                  </select>
                </div>
                <span className="min-w-[70px] text-center font-medium text-slate-600">
                  Page {pageIndex + 1} of {pageCount}
                </span>
                <div className="flex items-center gap-1.5">
                  <button type="button" className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#d7e3db] bg-white text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45" onClick={() => setPageIndex(0)} disabled={!canPreviousPage}>
                    <ChevronsLeft className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#d7e3db] bg-white text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45" onClick={() => setPageIndex((prev) => Math.max(prev - 1, 0))} disabled={!canPreviousPage}>
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#d7e3db] bg-white text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45" onClick={() => setPageIndex((prev) => Math.min(prev + 1, pageCount - 1))} disabled={!canNextPage}>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#d7e3db] bg-white text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45" onClick={() => setPageIndex(Math.max(pageCount - 1, 0))} disabled={!canNextPage}>
                    <ChevronsRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
