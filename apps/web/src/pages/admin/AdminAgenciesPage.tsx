import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useBranch } from "@/context/BranchProvider";
import { api } from "@/services/api";

type DatePreset = "Today" | "Yesterday" | "Last 7 days" | "This month" | "Last month" | "Custom range";

type AgencyRow = {
  id: string;
  agencyName?: string | null;
  agencyCode?: string | null;
  tin?: string | null;
  licenseNumber: string;
  registrationNumber?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  country?: string | null;
  province?: string | null;
  district?: string | null;
  city?: string | null;
  address?: string | null;
  fleetSize?: number | null;
  busTypes?: string | null;
  seatCapacity?: number | null;
  bankName?: string | null;
  bankAccount?: string | null;
  momoNumber?: string | null;
  commissionRate?: number | null;
  status: "PENDING" | "APPROVED" | "SUSPENDED" | string;
  createdBy?: string | null;
  createdAt: string;
  updatedAt: string;
};

type AgencyForm = {
  agencyName: string;
  agencyCode: string;
  tin: string;
  licenseNumber: string;
  registrationNumber: string;
  phone: string;
  email: string;
  website: string;
  country: string;
  province: string;
  district: string;
  city: string;
  address: string;
  bankName: string;
  bankAccount: string;
  momoNumber: string;
  status: "PENDING" | "APPROVED" | "SUSPENDED";
};

const datePresets: DatePreset[] = ["Today", "Yesterday", "Last 7 days", "This month", "Last month", "Custom range"];

const initialForm: AgencyForm = {
  agencyName: "",
  agencyCode: "",
  tin: "",
  licenseNumber: "",
  registrationNumber: "",
  phone: "",
  email: "",
  website: "",
  country: "",
  province: "",
  district: "",
  city: "",
  address: "",
  bankName: "",
  bankAccount: "",
  momoNumber: "",
  status: "APPROVED"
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

const buildAgencyCode = (name: string) => {
  const cleaned = name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned.slice(0, 24);
};

const normalizeCity = (value?: string | null) => value?.trim().toLowerCase() || "";
const toForm = (agency: AgencyRow): AgencyForm => ({
  agencyName: agency.agencyName || "",
  agencyCode: agency.agencyCode || "",
  tin: agency.tin || "",
  licenseNumber: agency.licenseNumber || "",
  registrationNumber: agency.registrationNumber || "",
  phone: agency.phone || "",
  email: agency.email || "",
  website: agency.website || "",
  country: agency.country || "",
  province: agency.province || "",
  district: agency.district || "",
  city: agency.city || "",
  address: agency.address || "",
  bankName: agency.bankName || "",
  bankAccount: agency.bankAccount || "",
  momoNumber: agency.momoNumber || "",
  status: agency.status === "PENDING" || agency.status === "SUSPENDED" ? agency.status : "APPROVED"
});

export default function AdminAgenciesPage() {
  const { branch } = useBranch();
  const defaultRange = getPresetValues("This month");
  const [agencies, setAgencies] = useState<AgencyRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isTogglingStatus, setIsTogglingStatus] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingAgencyId, setEditingAgencyId] = useState<string | null>(null);
  const [confirmAgency, setConfirmAgency] = useState<AgencyRow | null>(null);
  const [form, setForm] = useState<AgencyForm>(initialForm);
  const [isAgencyCodeManual, setIsAgencyCodeManual] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<DatePreset>("This month");
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);

  const activeFrom = fromDate ? startOfDay(fromDate) : null;
  const activeTo = toDate ? endOfDay(toDate) : null;

  const visibleAgencies = useMemo(() => {
    const branchFiltered = branch === "All Locations"
      ? agencies
      : agencies.filter((agency) => normalizeCity(agency.city) === normalizeCity(branch));

    if (!activeFrom || !activeTo) return branchFiltered;

    return branchFiltered.filter((agency) => {
      const createdAt = new Date(agency.createdAt);
      return createdAt >= activeFrom && createdAt <= activeTo;
    });
  }, [activeFrom, activeTo, agencies, branch]);

  const isEditing = Boolean(editingAgencyId);

  const resetFormState = () => {
    setForm(initialForm);
    setEditingAgencyId(null);
    setIsAgencyCodeManual(false);
    setShowForm(false);
  };

  const loadAgencies = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await api.get<AgencyRow[]>("/admin/agencies");
      setAgencies(response.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load agencies.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadAgencies();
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
    setEditingAgencyId(null);
    setIsAgencyCodeManual(false);
    setShowForm(true);
  };

  const openEditForm = (agency: AgencyRow) => {
    setError("");
    setSuccess("");
    setForm(toForm(agency));
    setEditingAgencyId(agency.id);
    setIsAgencyCodeManual(Boolean(agency.agencyCode));
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");
    setSuccess("");
    try {
      if (editingAgencyId) {
        await api.patch(`/admin/agencies/${editingAgencyId}`, form);
        setSuccess("Agency updated successfully.");
      } else {
        await api.post("/admin/agencies", form);
        setSuccess("Agency created successfully.");
      }
      resetFormState();
      await loadAgencies();
    } catch (err: any) {
      setError(err?.response?.data?.message || `Failed to ${editingAgencyId ? "update" : "create"} agency.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusToggle = async (agency: AgencyRow) => {
    setIsTogglingStatus(agency.id);
    setError("");
    setSuccess("");
    try {
      if (agency.status === "SUSPENDED") {
        await api.patch(`/admin/agencies/${agency.id}/unsuspend`);
        setSuccess("Agency restored successfully.");
      } else {
        await api.patch(`/admin/agencies/${agency.id}/suspend`);
        setSuccess("Agency suspended.");
      }
      await loadAgencies();
    } catch (err: any) {
      setError(err?.response?.data?.message || `Failed to ${agency.status === "SUSPENDED" ? "unsuspend" : "suspend"} agency.`);
    } finally {
      setIsTogglingStatus(null);
    }
  };

  const handleDelete = async () => {
    if (!confirmAgency) return;
    setIsDeleting(true);
    setError("");
    setSuccess("");
    try {
      await api.delete(`/admin/agencies/${confirmAgency.id}`);
      setSuccess("Agency deleted.");
      setConfirmAgency(null);
      await loadAgencies();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to delete agency.");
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
          <h2 className="text-3xl font-extrabold text-slate-900">Agency Management</h2>
          <p className="text-sm text-[var(--muted)]">Create, edit, review, and delete bus agencies.</p>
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
          <Button type="button" onClick={openCreateForm}>Create Agency</Button>
        </div>
      </div>

      <div className="grid gap-4 grid-cols-1">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold">Registered Agencies</h3>
              <p className="text-xs text-[var(--muted)]">
                {branch === "All Locations" ? "Showing all locations" : `Filtered by ${branch}`}
              </p>
            </div>
            <span className="text-sm text-[var(--muted)]">{visibleAgencies.length} shown</span>
          </div>
          {isLoading ? (
            <p className="mt-3 text-sm text-[var(--muted)]">Loading agencies...</p>
          ) : visibleAgencies.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--muted)]">No agencies found for the selected filters.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                  <tr>
                    <th className="px-2 py-2">Agency</th>
                    <th className="px-2 py-2">Code</th>
                    <th className="px-2 py-2">City</th>
                    <th className="px-2 py-2">Phone</th>
                    <th className="px-2 py-2">Status</th>
                    <th className="px-2 py-2">Created</th>
                    <th className="px-2 py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleAgencies.map((agency) => (
                    <tr key={agency.id} className="border-t border-[#ecf3ef]">
                      <td className="px-2 py-2">
                        <p className="font-semibold text-slate-800">{agency.agencyName || "-"}</p>
                        <p className="text-xs text-[var(--muted)]">{agency.licenseNumber}</p>
                      </td>
                      <td className="px-2 py-2 text-slate-800">{agency.agencyCode || "-"}</td>
                      <td className="px-2 py-2 text-slate-800">{agency.city || "-"}</td>
                      <td className="px-2 py-2 text-slate-800">{agency.phone || "-"}</td>
                      <td className="px-2 py-2">
                        <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{agency.status}</span>
                      </td>
                      <td className="px-2 py-2 text-xs text-[var(--muted)]">{new Date(agency.createdAt).toLocaleDateString()}</td>
                      <td className="px-2 py-2">
                        <div className="flex flex-wrap gap-2">
                          <Button type="button" variant="outline" className="px-3 py-1.5 text-xs" onClick={() => openEditForm(agency)}>Edit</Button>
                          <Button type="button" variant="outline" className={`px-3 py-1.5 text-xs ${agency.status === "SUSPENDED" ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50" : ""}`} disabled={isTogglingStatus === agency.id} onClick={() => handleStatusToggle(agency)}>
                            {isTogglingStatus === agency.id ? "Updating..." : agency.status === "SUSPENDED" ? "Unsuspend" : "Suspend"}
                          </Button>
                          <Button type="button" variant="outline" className="border-red-200 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50" onClick={() => setConfirmAgency(agency)}>Delete</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-40">
          <div className="absolute inset-0 bg-transparent" onClick={resetFormState} />
          <div className="absolute right-0 top-20 h-[calc(100%-5rem)] w-full max-w-xl overflow-y-auto rounded-l-2xl border border-[var(--border)] bg-[var(--card)] shadow-xl transition-transform duration-300 translate-x-0 sm:right-4 sm:top-24 sm:h-[calc(100%-6.5rem)]" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 sm:p-5">
              <Card className="p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold sm:text-lg">{isEditing ? "Edit Agency" : "Create Agency"}</h3>
                  <Button type="button" variant="outline" className="px-3 py-1.5 text-xs sm:text-sm" onClick={resetFormState}>Close</Button>
                </div>
                <form className="mt-3 grid gap-1.5 sm:gap-2" onSubmit={handleSubmit}>
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-xs sm:text-sm" placeholder="Agency Name" value={form.agencyName} onChange={(e) => {
                    const agencyName = e.target.value;
                    setForm((prev) => ({ ...prev, agencyName, agencyCode: isAgencyCodeManual ? prev.agencyCode : buildAgencyCode(agencyName) }));
                  }} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-xs sm:text-sm" placeholder="Agency Code" value={form.agencyCode} onChange={(e) => {
                    const agencyCode = e.target.value.toUpperCase();
                    setIsAgencyCodeManual(agencyCode.trim().length > 0);
                    setForm((prev) => ({ ...prev, agencyCode }));
                  }} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-xs sm:text-sm" placeholder="TIN" value={form.tin} onChange={(e) => setForm((prev) => ({ ...prev, tin: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-xs sm:text-sm" placeholder="License Number" value={form.licenseNumber} onChange={(e) => setForm((prev) => ({ ...prev, licenseNumber: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-xs sm:text-sm" placeholder="Registration Number" value={form.registrationNumber} onChange={(e) => setForm((prev) => ({ ...prev, registrationNumber: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-xs sm:text-sm" placeholder="Phone" value={form.phone} onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-xs sm:text-sm" type="email" placeholder="Email" value={form.email} onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-xs sm:text-sm" placeholder="Website" value={form.website} onChange={(e) => setForm((prev) => ({ ...prev, website: e.target.value }))} />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-xs sm:text-sm" placeholder="Country" value={form.country} onChange={(e) => setForm((prev) => ({ ...prev, country: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-xs sm:text-sm" placeholder="Province" value={form.province} onChange={(e) => setForm((prev) => ({ ...prev, province: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-xs sm:text-sm" placeholder="District" value={form.district} onChange={(e) => setForm((prev) => ({ ...prev, district: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-xs sm:text-sm" placeholder="City" value={form.city} onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-xs sm:text-sm" placeholder="Address" value={form.address} onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-xs sm:text-sm" placeholder="Bank Name" value={form.bankName} onChange={(e) => setForm((prev) => ({ ...prev, bankName: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-xs sm:text-sm" placeholder="Bank Account" value={form.bankAccount} onChange={(e) => setForm((prev) => ({ ...prev, bankAccount: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-xs sm:text-sm" placeholder="MoMo Number" value={form.momoNumber} onChange={(e) => setForm((prev) => ({ ...prev, momoNumber: e.target.value }))} required />
                  <select className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-xs sm:text-sm" value={form.status} onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value as AgencyForm["status"] }))}>
                    <option value="APPROVED">Approved</option>
                    <option value="PENDING">Pending</option>
                    <option value="SUSPENDED">Suspended</option>
                  </select>
                  <Button type="submit" disabled={isSubmitting} className="mt-1 px-3 py-2 text-xs sm:text-sm">{isSubmitting ? (isEditing ? "Saving..." : "Creating...") : isEditing ? "Save Changes" : "Create Agency"}</Button>
                </form>
              </Card>
            </div>
          </div>
        </div>
      )}

      {confirmAgency && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/20 px-4">
          <div className="w-full max-w-md rounded-[28px] border border-red-200 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-xl text-red-600">!</div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-600">Danger Zone</p>
                <h3 className="mt-1 text-xl font-extrabold text-slate-900">Delete agency?</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">You are about to permanently remove <span className="font-semibold text-slate-900">{confirmAgency.agencyName || "this agency"}</span>. This action cannot be undone.</p>
                <div className="mt-4 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">Agencies with linked users, routes, fleet, trips, or bookings cannot be deleted.</div>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <Button type="button" variant="outline" className="px-4 py-2" onClick={() => setConfirmAgency(null)} disabled={isDeleting}>Cancel</Button>
              <Button type="button" className="bg-red-600 px-4 py-2 text-white hover:bg-red-700" onClick={handleDelete} disabled={isDeleting}>{isDeleting ? "Deleting..." : "Delete Agency"}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

