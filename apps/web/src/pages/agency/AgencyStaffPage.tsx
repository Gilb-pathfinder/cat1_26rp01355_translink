import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";

type StaffRow = {
  id: string;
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

type CreateStaffForm = {
  fullName: string;
  phone: string;
  email: string;
  password: string;
  stationName: string;
};

const initialForm: CreateStaffForm = {
  fullName: "",
  phone: "",
  email: "",
  password: "",
  stationName: ""
};

export default function AgencyStaffPage() {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState<CreateStaffForm>(initialForm);

  const loadStaff = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await api.get<StaffRow[]>("/agency/staff");
      setStaff(response.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load staff.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadStaff();
  }, []);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await api.post("/agency/staff", {
        fullName: form.fullName,
        phone: form.phone,
        email: form.email || undefined,
        password: form.password,
        stationName: form.stationName
      });
      setSuccess("Staff user created successfully.");
      setForm(initialForm);
      setShowCreateForm(false);
      await loadStaff();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to create staff.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">Staff Management</h2>
          <p className="text-sm text-[var(--muted)]">Create and manage staff accounts for your agency.</p>
        </div>
        <Button type="button" onClick={() => setShowCreateForm(true)}>
          Create Staff
        </Button>
      </div>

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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {showCreateForm && (
        <div className="fixed inset-0 z-40">
          <div className="absolute inset-0 bg-transparent" onClick={() => setShowCreateForm(false)} />
          <div
            className="absolute right-0 top-20 h-[calc(100%-5rem)] w-full max-w-xl overflow-y-auto rounded-l-2xl border border-[var(--border)] bg-[var(--card)] shadow-xl sm:right-4 sm:top-24 sm:h-[calc(100%-6.5rem)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 sm:p-5">
              <Card className="p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold sm:text-lg">Create Staff</h3>
                  <Button type="button" variant="outline" className="px-3 py-1.5 text-xs sm:text-sm" onClick={() => setShowCreateForm(false)}>
                    Close
                  </Button>
                </div>

                <form className="mt-3 grid gap-2" onSubmit={handleCreateStaff}>
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" placeholder="Full Name" value={form.fullName} onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" placeholder="Phone" value={form.phone} onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" type="email" placeholder="Email (optional)" value={form.email} onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))} />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" type="password" placeholder="Password" value={form.password} onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))} minLength={6} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" placeholder="Station Name" value={form.stationName} onChange={(e) => setForm((prev) => ({ ...prev, stationName: e.target.value }))} required />
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Creating..." : "Create Staff"}
                  </Button>
                </form>
              </Card>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
