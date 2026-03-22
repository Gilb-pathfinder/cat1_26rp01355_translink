import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";

type StationRow = {
  id: string;
  name: string;
  city?: string | null;
  createdAt: string;
};

const initialForm = { name: "", city: "" };

export default function AgencyStationsPage() {
  const [stations, setStations] = useState<StationRow[]>([]);
  const [form, setForm] = useState(initialForm);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadStations = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await api.get<StationRow[]>("/agency/stations");
      setStations(response.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load stations.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadStations();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await api.post("/agency/stations", {
        name: form.name,
        city: form.city || undefined
      });
      setForm(initialForm);
      setShowCreateForm(false);
      setSuccess("Station created.");
      await loadStations();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to create station.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900">Stations</h2>
          <p className="text-sm text-[var(--muted)]">Create and manage stations for your agency.</p>
        </div>
        <Button type="button" onClick={() => setShowCreateForm(true)}>
          Create Station
        </Button>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {success && <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">{success}</p>}

      <Card>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">Agency Stations</h3>
          <span className="text-sm text-[var(--muted)]">{stations.length} total</span>
        </div>

        {isLoading ? (
          <p className="mt-3 text-sm text-[var(--muted)]">Loading stations...</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-2 py-2">Station</th>
                  <th className="px-2 py-2">City</th>
                  <th className="px-2 py-2">Created</th>
                </tr>
              </thead>
              <tbody>
                {stations.map((station) => (
                  <tr key={station.id} className="border-t border-[#ecf3ef]">
                    <td className="px-2 py-2 font-semibold text-slate-800">{station.name}</td>
                    <td className="px-2 py-2">{station.city || "-"}</td>
                    <td className="px-2 py-2 text-xs text-[var(--muted)]">{new Date(station.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
                {!isLoading && stations.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-2 py-4 text-center text-[var(--muted)]">No stations created yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {showCreateForm && (
        <div className="fixed inset-0 z-40">
          <div className="absolute inset-0 bg-transparent" onClick={() => setShowCreateForm(false)} />
          <div className="absolute right-0 top-20 h-[calc(100%-5rem)] w-full max-w-xl overflow-y-auto rounded-l-2xl border border-[var(--border)] bg-[var(--card)] shadow-xl sm:right-4 sm:top-24 sm:h-[calc(100%-6.5rem)]" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 sm:p-5">
              <Card className="p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold sm:text-lg">Create Station</h3>
                  <Button type="button" variant="outline" className="px-3 py-1.5 text-xs sm:text-sm" onClick={() => setShowCreateForm(false)}>
                    Close
                  </Button>
                </div>
                <form className="mt-3 grid gap-2" onSubmit={handleCreate}>
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" placeholder="Station Name" value={form.name} onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))} required />
                  <input className="w-full rounded-md border border-[#d7e3db] bg-white px-2.5 py-2 text-sm" placeholder="City (optional)" value={form.city} onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))} />
                  <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Creating..." : "Create Station"}</Button>
                </form>
              </Card>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
