import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { api } from "@/services/api";

type StationRow = {
  id: string;
  name: string;
  city?: string | null;
  createdAt: string;
  staffCount: number;
  timetableCount: number;
  agency: {
    id: string;
    name: string;
    agencyName?: string | null;
    city?: string | null;
  };
};

export default function AdminStationsPage() {
  const [stations, setStations] = useState<StationRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadStations = async () => {
      setIsLoading(true);
      setError("");
      try {
        const response = await api.get<StationRow[]>("/admin/stations");
        setStations(response.data);
      } catch (err: any) {
        setError(err?.response?.data?.message || "Failed to load stations.");
      } finally {
        setIsLoading(false);
      }
    };

    void loadStations();
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-3xl font-extrabold text-slate-900">Stations</h2>
        <p className="text-sm text-[var(--muted)]">Read-only view of agency stations, linked staff, and timetable counts.</p>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <Card>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">Registered Stations</h3>
          <span className="text-sm text-[var(--muted)]">{isLoading ? "Loading..." : `${stations.length} total`}</span>
        </div>

        {isLoading ? (
          <p className="mt-3 text-sm text-[var(--muted)]">Loading stations...</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-2 py-2">Station</th>
                  <th className="px-2 py-2">Agency</th>
                  <th className="px-2 py-2">City</th>
                  <th className="px-2 py-2">Staff</th>
                  <th className="px-2 py-2">Timetables</th>
                  <th className="px-2 py-2">Created</th>
                </tr>
              </thead>
              <tbody>
                {stations.map((station) => (
                  <tr key={station.id} className="border-t border-[#ecf3ef]">
                    <td className="px-2 py-2 font-semibold text-slate-800">{station.name}</td>
                    <td className="px-2 py-2">{station.agency.agencyName || station.agency.name}</td>
                    <td className="px-2 py-2">{station.city || station.agency.city || "-"}</td>
                    <td className="px-2 py-2">{station.staffCount}</td>
                    <td className="px-2 py-2">{station.timetableCount}</td>
                    <td className="px-2 py-2 text-xs text-[var(--muted)]">{new Date(station.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
                {!isLoading && stations.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-2 py-4 text-center text-[var(--muted)]">No stations found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
