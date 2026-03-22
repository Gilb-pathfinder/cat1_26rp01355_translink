import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";

type StationOption = {
  id: string;
  name: string;
};

type StaffRow = {
  id: string;
  stationId?: string | null;
  stationName: string;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    phone: string;
    email?: string | null;
    isActive: boolean;
  };
};

type StaffForm = {
  fullName: string;
  phone: string;
  email: string;
  password: string;
  stationId: string;
  isActive: boolean;
};

const initialForm: StaffForm = {
  fullName: "",
  phone: "",
  email: "",
  password: "",
  stationId: "",
  isActive: true
};

export default function AgencyStaffPage() {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [stations, setStations] = useState<StationOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [busyStaffId, setBusyStaffId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState<StaffForm>(initialForm);

  const loadData = async () => {
    setIsLoading(true);
    setError("");
    try {
      const [staffRes, stationsRes] = await Promise.all([
        api.get<StaffRow[]>("/agency/staff"),
        api.get<StationOption[]>("/agency/stations")
      ]);
      setStaff(staffRes.data);
      setStations(stationsRes.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load staff.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const closeForm = () => {
    setShowForm(false);
    setEditingStaffId(null);
    setForm(initialForm);
  };

  const openCreateForm = () => {
    setEditingStaffId(null);
    setForm(initialForm);
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const openEditForm = (row: StaffRow) => {
    setEditingStaffId(row.user.id);
    setForm({
      fullName: row.user.fullName,
      phone: row.user.phone,
      email: row.user.email || "",
      password: "",
      stationId: row.stationId || "",
      isActive: row.user.isActive
    });
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");
    setSuccess("");
    try {
      if (editingStaffId) {
        await api.patch(`/agency/staff/${editingStaffId}`, {
          fullName: form.fullName,
          phone: form.phone,
          email: form.email || null,
          password: form.password || undefined,
          stationId: form.stationId,
          isActive: form.isActive
        });
        setSuccess("Staff user updated successfully.");
      } else {
        await api.post("/agency/staff", {
          fullName: form.fullName,
          phone: form.phone,
          email: form.email || undefined,
          password: form.password,
          stationId: form.stationId
        });
        setSuccess("Staff user created successfully.");
      }
      closeForm();
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.message || `Failed to ${editingStaffId ? "update" : "create"} staff.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusToggle = async (row: StaffRow) => {
    setBusyStaffId(row.user.id);
    setError("");
    setSuccess("");
    try {
      await api.patch(`/agency/staff/${row.user.id}/status`, { isActive: !row.user.isActive });
      setSuccess(`Staff user ${row.user.isActive ? "deactivated" : "activated"} successfully.`);
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to update staff status.");
    } finally {
      setBusyStaffId(null);
    }
  };

  const handleDelete = async (row: StaffRow) => {
    const confirmed = window.confirm(`Delete ${row.user.fullName}?`);
    if (!confirmed) return;

    setBusyStaffId(row.user.id);
    setError("");
    setSuccess("");
    try {
      await api.delete(`/agency/staff/${row.user.id}`);
      setSuccess("Staff user deleted successfully.");
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to delete staff.");
    } finally {
      setBusyStaffId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">Staff Management</h2>
          <p className="text-sm text-[var(--muted)]">Create and manage staff accounts for your agency stations.</p>
        </div>
        <Button type="button" onClick={openCreateForm} disabled={stations.length === 0}>
          Create Staff
        </Button>
      </div>

      {stations.length === 0 && !isLoading && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-700">Create a station first before adding staff.</p>
      )}
      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {success && <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">{success}</p>}

      <Card>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">Agency Staff</h3>
          <span className="text-sm text-[var(--muted)]">{staff.length} total</span>
        </div>

        {isLoading ? (
          <p className="mt-3 text-sm text-[var(--muted)]">Loading staff...</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-2 py-2">Name</th>
                  <th className="px-2 py-2">Phone</th>
                  <th className="px-2 py-2">Station</th>
                  <th className="px-2 py-2">Status</th>
                  <th className="px-2 py-2">Created</th>
                  <th className="px-2 py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {staff.map((row) => (
                  <tr key={row.id} className="border-t border-[#ecf3ef]">
                    <td className="px-2 py-2">
                      <p className="font-semibold text-slate-800">{row.user.fullName}</p>
                      <p className="text-xs text-[var(--muted)]">{row.user.email || "-"}</p>
                    </td>
                    <td className="px-2 py-2">{row.user.phone}</td>
                    <td className="px-2 py-2">{row.stationName}</td>
                    <td className="px-2 py-2">
                      <span className={`rounded-full px-2 py-1 text-xs font-semibold ${row.user.isActive ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-700"}`}>
                        {row.user.isActive ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-xs text-[var(--muted)]">{new Date(row.createdAt).toLocaleDateString()}</td>
                    <td className="px-2 py-2">
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" variant="outline" className="px-3 py-1.5 text-xs" onClick={() => openEditForm(row)}>
                          Edit
                        </Button>
                        <Button type="button" variant="outline" className="px-3 py-1.5 text-xs" onClick={() => void handleStatusToggle(row)} disabled={busyStaffId === row.user.id}>
                          {row.user.isActive ? "Deactivate" : "Activate"}
                        </Button>
                        <Button type="button" variant="outline" className="px-3 py-1.5 text-xs text-red-600" onClick={() => void handleDelete(row)} disabled={busyStaffId === row.user.id}>
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!isLoading && staff.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-2 py-4 text-center text-[var(--muted)]">No staff created yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {showForm && (
        <div className="fixed inset-0 z-40">
          <div className="absolute inset-0 bg-transparent" onClick={closeForm} />
          <div className="absolute right-0 top-20 h-[calc(100%-5rem)] w-full max-w-xl overflow-y-auto rounded-l-2xl border border-[var(--border)] bg-[var(--card)] shadow-xl sm:right-4 sm:top-24 sm:h-[calc(100%-6.5rem)]" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 sm:p-5">
              <Card className="p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold sm:text-lg">{editingStaffId ? "Edit Staff" : "Create Staff"}</h3>
                  <Button type="button" variant="outline" className="px-3 py-1.5 text-xs sm:text-sm" onClick={closeForm}>
                    Close
                  </Button>
                </div>

                <form className="mt-3 grid gap-2" onSubmit={handleSubmit}>
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" placeholder="Full Name" value={form.fullName} onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" placeholder="Phone" value={form.phone} onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" type="email" placeholder="Email (optional)" value={form.email} onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))} />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" type="password" placeholder={editingStaffId ? "New Password (optional)" : "Password"} value={form.password} onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))} minLength={6} required={!editingStaffId} />
                  <select className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" value={form.stationId} onChange={(e) => setForm((prev) => ({ ...prev, stationId: e.target.value }))} required>
                    <option value="">Select Station</option>
                    {stations.map((station) => (
                      <option key={station.id} value={station.id}>{station.name}</option>
                    ))}
                  </select>
                  {editingStaffId && (
                    <label className="flex items-center gap-2 rounded-md border border-[#d7e3db] bg-white px-3 py-2 text-sm text-slate-700">
                      <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))} />
                      Active user
                    </label>
                  )}
                  <Button type="submit" disabled={isSubmitting}>{isSubmitting ? (editingStaffId ? "Saving..." : "Creating...") : (editingStaffId ? "Save Changes" : "Create Staff")}</Button>
                </form>
              </Card>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
