import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronsLeft, ChevronRight, ChevronsRight } from "lucide-react";
import {
  type ColumnDef,
  type PaginationState,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable
} from "@tanstack/react-table";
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
  role: "PASSENGER",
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
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 5 });

  const isEditing = Boolean(editingUserId);

  const filteredUsers = useMemo(() => {
    if (!fromDate || !toDate) return users;
    const activeFrom = startOfDay(fromDate);
    const activeTo = endOfDay(toDate);
    return users.filter((user) => {
      const createdAt = new Date(user.createdAt);
      return createdAt >= activeFrom && createdAt <= activeTo;
    });
  }, [fromDate, toDate, users]);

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
      setUsers(usersRes.data.filter((user) => user.role !== "PASSENGER"));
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

  useEffect(() => {
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }, [selectedPreset, fromDate, toDate, users.length]);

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
  const roleNeedsAgency = form.role === "AGENCY" || form.role === "STAFF";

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
        ...(form.agencyId ? { agencyId: form.agencyId } : {}),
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

  const columns = useMemo<ColumnDef<UserRow>[]>(() => [
    {
      header: "Name",
      accessorKey: "fullName",
      cell: ({ row }) => (
        <div>
          <p className="font-semibold text-slate-900">{row.original.fullName}</p>
          <p className="mt-1 text-xs text-slate-500">{row.original.email || "-"}</p>
        </div>
      )
    },
    {
      header: "Phone",
      accessorKey: "phone",
      cell: ({ row }) => <span className="font-medium text-slate-800">{row.original.phone}</span>
    },
    {
      header: "Role",
      accessorKey: "role",
      cell: ({ row }) => (
        <span className="inline-flex min-w-[92px] justify-center rounded-md border border-[#d7e3db] bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700">
          {row.original.role}
        </span>
      )
    },
    {
      header: "Agency",
      id: "agency",
      cell: ({ row }) => row.original.agency?.agencyName || row.original.agency?.name || "-"
    },
    {
      header: "Status",
      id: "status",
      cell: ({ row }) => (
        <span className={`inline-flex min-w-[82px] justify-center rounded-md px-2.5 py-1 text-xs font-semibold ${row.original.isActive === false ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>
          {row.original.isActive === false ? "INACTIVE" : "ACTIVE"}
        </span>
      )
    },
    {
      header: "Created",
      accessorKey: "createdAt",
      cell: ({ row }) => <span className="text-xs font-medium text-slate-600">{new Date(row.original.createdAt).toLocaleDateString()}</span>
    },
    {
      header: "Actions",
      id: "actions",
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" className="rounded-md px-3 py-1.5 text-xs" onClick={() => openEditForm(row.original)}>Edit</Button>
          <Button type="button" variant="outline" className="rounded-md border-red-200 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50" onClick={() => setConfirmUser(row.original)}>Delete</Button>
        </div>
      )
    }
  ], []);

  const table = useReactTable({
    data: filteredUsers,
    columns,
    state: { pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel()
  });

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
          <Button type="button" onClick={openCreateForm}>Create User</Button>
        </div>
      </div>

      <Card className="overflow-hidden p-0">
        {isLoading ? (
          <p className="px-4 py-4 text-sm text-[var(--muted)] sm:px-5">Loading users...</p>
        ) : (
          <>
            <div className="overflow-auto bg-white">
              <table className="min-w-full border-collapse text-left text-sm text-slate-800">
                <thead className="bg-[#eef6f1] text-[11px] font-bold uppercase tracking-[0.18em] text-slate-600">
                  {table.getHeaderGroups().map((headerGroup) => (
                    <tr key={headerGroup.id}>
                      {headerGroup.headers.map((header) => (
                        <th key={header.id} className="border border-[#d7e3db] px-3 py-3">
                          {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                        </th>
                      ))}
                    </tr>
                  ))}
                </thead>
                <tbody>
                  {table.getRowModel().rows.map((row, index) => (
                    <tr key={row.id} className={index % 2 === 0 ? "bg-white" : "bg-[#fbfdfb]"}>
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="border border-[#dfe9e3] px-3 py-2.5 align-top">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {table.getRowModel().rows.length === 0 && (
                    <tr>
                      <td colSpan={columns.length} className="border border-[#dfe9e3] px-3 py-6 text-center text-sm text-slate-500">
                        No users found for this date range.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-[#d7e3db] bg-[#f9fcfa] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-sm text-slate-500">
                Showing {table.getRowModel().rows.length === 0 ? 0 : pagination.pageIndex * pagination.pageSize + 1}
                {" "}to{" "}
                {Math.min((pagination.pageIndex + 1) * pagination.pageSize, filteredUsers.length)} of {filteredUsers.length}
              </p>
              <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
                <div className="flex items-center gap-2">
                  <span>Rows per page</span>
                  <select
                    value={table.getState().pagination.pageSize}
                    onChange={(e) => table.setPageSize(Number(e.target.value))}
                    className="h-9 rounded-md border border-[#d7e3db] bg-white px-3 text-sm text-slate-700 outline-none"
                  >
                    {[5, 10, 15, 20, 50, 100, 150, 200, 300, 400, 500].map((size) => (
                      <option key={size} value={size}>{size}</option>
                    ))}
                  </select>
                </div>
                <span className="min-w-[92px] text-center font-medium text-slate-600">
                  Page {table.getPageCount() === 0 ? 0 : table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
                </span>
                <div className="flex items-center gap-2">
                  <button type="button" className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d7e3db] bg-white text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45" onClick={() => table.setPageIndex(0)} disabled={!table.getCanPreviousPage()}>
                    <ChevronsLeft className="h-4 w-4" />
                  </button>
                  <button type="button" className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d7e3db] bg-white text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button type="button" className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d7e3db] bg-white text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button type="button" className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d7e3db] bg-white text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45" onClick={() => table.setPageIndex(Math.max(table.getPageCount() - 1, 0))} disabled={!table.getCanNextPage()}>
                    <ChevronsRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </Card>

      {showForm && (
        <div className="fixed inset-0 z-40">
          <div className="absolute inset-0 bg-transparent" onClick={resetFormState} />
          <div className="absolute right-0 top-20 h-[calc(100%-5rem)] w-full max-w-xl overflow-y-auto rounded-l-2xl border border-[var(--border)] bg-[var(--card)] shadow-xl transition-transform duration-300 translate-x-0 sm:right-4 sm:top-24 sm:h-[calc(100%-6.5rem)]" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 sm:p-5">
              <Card className="p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold sm:text-lg">{isEditing ? "Edit User" : "Create User"}</h3>
                  <Button type="button" variant="outline" className="px-3 py-1.5 text-xs sm:text-sm" onClick={resetFormState}>Close</Button>
                </div>
                <form className="mt-3 grid gap-1.5 sm:gap-2" onSubmit={handleSubmit}>
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-xs sm:text-sm" placeholder="Full Name" value={form.fullName} onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-xs sm:text-sm" placeholder="Phone" value={form.phone} onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-xs sm:text-sm" type="email" placeholder="Email (optional)" value={form.email} onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))} />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-xs sm:text-sm" type="password" placeholder={isEditing ? "Leave blank to keep current password" : "Password"} value={form.password} onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))} minLength={6} required={!isEditing} />
                  <select className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-xs sm:text-sm" value={form.role} onChange={(e) => setForm((prev) => ({ ...prev, role: e.target.value as UserRole, agencyId: "" }))}>
                    <option value="AGENCY">AGENCY</option>
                    <option value="PASSENGER">PASSENGER</option>
                    <option value="STAFF">STAFF</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                  <select className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-xs sm:text-sm" value={form.agencyId} onChange={(e) => setForm((prev) => ({ ...prev, agencyId: e.target.value }))} required={roleNeedsAgency}>
                    <option value="">Select Agency</option>
                    {agencyOptions.map((agency) => (
                      <option key={agency.id} value={agency.id}>{agency.agencyName || agency.name}</option>
                    ))}
                  </select>
                  {!roleNeedsAgency && <p className="text-xs text-slate-500">Agency is optional for passenger and admin users.</p>}
                  {form.role === "AGENCY" && agencyOptions.length === 0 && <p className="text-xs text-amber-700">No agency without admin found. Create a new agency first or reassign an existing one.</p>}
                  <label className="flex items-center gap-2 pt-1 text-xs text-slate-700 sm:text-sm">
                    <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))} />
                    Active user
                  </label>
                  <Button type="submit" disabled={isSubmitting || (roleNeedsAgency && !form.agencyId) || (form.role === "AGENCY" && agencyOptions.length === 0)} className="mt-1 px-3 py-2 text-xs sm:text-sm">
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
