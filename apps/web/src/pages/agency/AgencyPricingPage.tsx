import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";

type RouteRow = {
  id: string;
  origin: string;
  destination: string;
  basePrice: number;
  distanceKm: number;
  updatedAt: string;
};

export default function AgencyPricingPage() {
  const [routes, setRoutes] = useState<RouteRow[]>([]);
  const [draftPrices, setDraftPrices] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [savingId, setSavingId] = useState<string>("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadRoutes = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await api.get<RouteRow[]>("/agency/routes");
      setRoutes(response.data);
      setDraftPrices(
        Object.fromEntries(response.data.map((route) => [route.id, String(route.basePrice)]))
      );
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load route pricing.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadRoutes();
  }, []);

  const savePrice = async (routeId: string) => {
    const raw = draftPrices[routeId];
    const nextPrice = Number(raw);
    if (!Number.isFinite(nextPrice) || nextPrice < 1) {
      setError("Price must be a number greater than 0.");
      return;
    }

    setSavingId(routeId);
    setError("");
    setSuccess("");
    try {
      await api.patch(`/agency/routes/${routeId}/price`, { basePrice: nextPrice });
      setSuccess("Route price updated.");
      setRoutes((prev) =>
        prev.map((route) => (route.id === routeId ? { ...route, basePrice: nextPrice } : route))
      );
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to update price.");
    } finally {
      setSavingId("");
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-3xl font-extrabold text-slate-900">Pricing Management</h2>
        <p className="text-sm text-[var(--muted)]">Update route fares used for schedule pricing.</p>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {success && <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">{success}</p>}

      <Card>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">Route Prices</h3>
          <span className="text-sm text-[var(--muted)]">{routes.length} routes</span>
        </div>

        {isLoading ? (
          <p className="mt-3 text-sm text-[var(--muted)]">Loading prices...</p>
        ) : routes.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--muted)]">No routes found. Add routes first.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-2 py-2">Route</th>
                  <th className="px-2 py-2">Distance</th>
                  <th className="px-2 py-2">Current Price</th>
                  <th className="px-2 py-2">New Price</th>
                  <th className="px-2 py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {routes.map((route) => (
                  <tr key={route.id} className="border-t border-[#ecf3ef]">
                    <td className="px-2 py-2 font-semibold text-slate-800">
                      {route.origin} - {route.destination}
                    </td>
                    <td className="px-2 py-2">{route.distanceKm} km</td>
                    <td className="px-2 py-2">RWF {route.basePrice.toLocaleString()}</td>
                    <td className="px-2 py-2">
                      <input
                        className="w-36 rounded-md border border-[#d7e3db] bg-white px-2 py-1.5 text-sm"
                        type="number"
                        min={1}
                        value={draftPrices[route.id] ?? ""}
                        onChange={(e) =>
                          setDraftPrices((prev) => ({ ...prev, [route.id]: e.target.value }))
                        }
                      />
                    </td>
                    <td className="px-2 py-2">
                      <Button
                        type="button"
                        variant="outline"
                        className="px-3 py-1.5 text-xs"
                        disabled={savingId === route.id}
                        onClick={() => savePrice(route.id)}
                      >
                        {savingId === route.id ? "Saving..." : "Update Price"}
                      </Button>
                    </td>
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
