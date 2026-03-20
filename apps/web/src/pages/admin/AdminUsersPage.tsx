import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";

type UserRole = "PASSENGER" | "AGENCY" | "STAFF" | "ADMIN";
type DatePreset = "Today" | "Yesterday" | "Last 7 days" | "This month" | "Last month" | "Custom range";

type Agency = {
  id: string;
  agencyName?: string | null;
  name: string;
  ownerId?: string | null;
};

type UserRow = {
  id: string;
  fullName: string;
  phone: string;
  email?: string | null;
  role: UserRole;
  isActive?: boolean;
  createdAt: string;
  agency?: { id: string; agencyName?: string | null; name: string } | null;
};

type UserForm = {
  fullName: string;
  phone: string;
  email: string;
  password: string;
  role: UserRole;
  agencyId: string;
  isActive: boolean;
};

const datePresets: DatePreset[] = ["Today", "Yesterday", "Last 7 days", "This month", "Last month", "Custom range"];

const initialForm: UserForm = {
  fullName: "",
  phone: "",
  email: "",
  password: "",
  role: "AGENCY",
  agencyId: "",
  isActive: true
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

const toForm = (user: UserRow): UserForm => ({
  fullName: user.fullName,
  phone: user.phone,
  email: user.email || "",
  password: "",
  role: user.role,
  agencyId: user.agency?.id || "",
  isActive: user.isActive ?? true
});

export default function AdminUsersPage() {
  const defaultRange = getPresetValues("This month");
  const [users, setUsers] = useState<UserRow[]>([]);
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [confirmUser, setConfirmUser] = useState<UserRow | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState<UserForm>(initialForm);
  const [selectedPreset, setSelectedPreset] = useState<DatePreset>("This month");
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);

  const unassignedAgencies = useMemo(() => agencies.filter((agency) => !agency.ownerId), [agencies]);
  const isEditing = Boolean(editingUserId);
  const activeFrom = fromDate ? startOfDay(fromDate) : null;
  const activeTo = toDate ? endOfDay(toDate) : null;

  const filteredUsers = useMemo(() => {
    if (!activeFrom || !activeTo) return users;
    return users.filter((user) => {
      const createdAt = new Date(user.createdAt);
      return createdAt >= activeFrom && createdAt <= activeTo;
    });
  }, [activeFrom, activeTo, users]);

  const resetFormState = () => {
    setForm(initialForm);
    setEditingUserId(null);
    setShowForm(false);
  };

  const loadData = async () => {
    setIsLoading(true);
    setError("");
    try {
      const [usersRes, agenciesRes] = await Promise.all([
        api.get<UserRow[]>("/admin/users"),
        api.get<Agency[]>("/admin/agencies")
      ]);
      setUsers(usersRes.data);
      setAgencies(agenciesRes.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load users data.");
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
    setEditingUserId(null);
    setShowForm(true);
  };

  const openEditForm = (user: UserRow) => {
    setError("");
    setSuccess("");
    setForm(toForm(user));
    setEditingUserId(user.id);
    setShowForm(true);
  };

  const agencyOptions = form.role === "AGENCY"
    ? agencies.filter((agency) => !agency.ownerId || agency.id === form.agencyId)
    : agencies;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");
    setSuccess("");
    try {
      const payload = {
        fullName: form.fullName,
        phone: form.phone,
        email: form.email.trim() ? form.email.trim() : null,
        ...(form.password.trim() ? { password: form.password } : {}),
        role: form.role,
        agencyId: form.agencyId,
        isActive: form.isActive
      };

      if (editingUserId) {
        await api.patch(`/admin/users/${editingUserId}`, payload);
        setSuccess("User updated successfully.");
      } else {
        await api.post("/admin/users", {
          ...payload,
          password: form.password
        });
        setSuccess("User created successfully.");
      }

      resetFormState();
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.message || `Failed to ${editingUserId ? "update" : "create"} user.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmUser) return;
    setIsDeleting(true);
    setError("");
    setSuccess("");
    try {
      await api.delete(`/admin/users/${confirmUser.id}`);
      setSuccess("User deleted.");
      setConfirmUser(null);
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to delete user.");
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
          <h2 className="text-3xl font-extrabold text-slate-900">User Management</h2>
          <p className="text-sm text-[var(--muted)]">Create, edit, activate, and delete platform users.</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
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
          <Button type="button" onClick={openCreateForm}>Create User</Button>
        </div>
      </div>

      <Card>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">Registered Users</h3>
          <span className="text-sm text-[var(--muted)]">{filteredUsers.length} total</span>
        </div>
        {isLoading ? (
          <p className="mt-3 text-sm text-[var(--muted)]">Loading users...</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-2 py-2">Name</th>
                  <th className="px-2 py-2">Phone</th>
                  <th className="px-2 py-2">Role</th>
                  <th className="px-2 py-2">Agency</th>
                  <th className="px-2 py-2">Status</th>
                  <th className="px-2 py-2">Created</th>
                  <th className="px-2 py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="border-t border-[#ecf3ef]">
                    <td className="px-2 py-2">
                      <p className="font-semibold text-slate-800">{user.fullName}</p>
                      <p className="text-xs text-[var(--muted)]">{user.email || "-"}</p>
                    </td>
                    <td className="px-2 py-2">{user.phone}</td>
                    <td className="px-2 py-2"><span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{user.role}</span></td>
                    <td className="px-2 py-2">{user.agency?.agencyName || user.agency?.name || "-"}</td>
                    <td className="px-2 py-2">
                      <span className={`rounded-full px-2 py-1 text-xs font-semibold ${user.isActive === false ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>
                        {user.isActive === false ? "INACTIVE" : "ACTIVE"}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-xs text-[var(--muted)]">{new Date(user.createdAt).toLocaleDateString()}</td>
                    <td className="px-2 py-2">
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" variant="outline" className="px-3 py-1.5 text-xs" onClick={() => openEditForm(user)}>Edit</Button>
                        <Button type="button" variant="outline" className="border-red-200 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50" onClick={() => setConfirmUser(user)}>Delete</Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-2 py-4 text-center text-[var(--muted)]">No users found for this date range.</td>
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
                  <h3 className="text-base font-bold sm:text-lg">{isEditing ? "Edit User" : "Create User"}</h3>
                  <Button type="button" variant="outline" className="px-3 py-1.5 text-xs sm:text-sm" onClick={resetFormState}>Close</Button>
                </div>

                <form className="mt-3 grid gap-2" onSubmit={handleSubmit}>
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" placeholder="Full Name" value={form.fullName} onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" placeholder="Phone" value={form.phone} onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" type="email" placeholder="Email (optional)" value={form.email} onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))} />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" type="password" placeholder={isEditing ? "Leave blank to keep current password" : "Password"} value={form.password} onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))} minLength={6} required={!isEditing} />
                  <select className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" value={form.role} onChange={(e) => setForm((prev) => ({ ...prev, role: e.target.value as UserRole, agencyId: "" }))}>
                    <option value="AGENCY">AGENCY</option>
                    <option value="PASSENGER">PASSENGER</option>
                    <option value="STAFF">STAFF</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                  <select className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" value={form.agencyId} onChange={(e) => setForm((prev) => ({ ...prev, agencyId: e.target.value }))} required>
                    <option value="">Select Agency</option>
                    {agencyOptions.map((agency) => (
                      <option key={agency.id} value={agency.id}>{agency.agencyName || agency.name}</option>
                    ))}
                  </select>
                  {form.role === "AGENCY" && agencyOptions.length === 0 && <p className="text-xs text-amber-700">No agency without admin found. Create a new agency first or reassign an existing one.</p>}
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))} />
                    Active user
                  </label>
                  <Button type="submit" disabled={isSubmitting || !form.agencyId || (form.role === "AGENCY" && agencyOptions.length === 0)}>
                    {isSubmitting ? (isEditing ? "Saving..." : "Creating...") : isEditing ? "Save Changes" : "Create User"}
                  </Button>
                </form>
              </Card>
            </div>
          </div>
        </div>
      )}

      {confirmUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/20 px-4">
          <div className="w-full max-w-md rounded-[28px] border border-red-200 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-xl text-red-600">!</div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-600">Danger Zone</p>
                <h3 className="mt-1 text-xl font-extrabold text-slate-900">Delete user?</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">You are about to delete <span className="font-semibold text-slate-900">{confirmUser.fullName}</span>.</p>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <Button type="button" variant="outline" className="px-4 py-2" onClick={() => setConfirmUser(null)} disabled={isDeleting}>Cancel</Button>
              <Button type="button" className="bg-red-600 px-4 py-2 text-white hover:bg-red-700" onClick={handleDelete} disabled={isDeleting}>{isDeleting ? "Deleting..." : "Delete User"}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
