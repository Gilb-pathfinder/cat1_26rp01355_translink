import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";

const today = new Date().toISOString().split("T")[0];

type RouteResult = {
  id: string;
  company: string;
  origin: string;
  destination: string;
  departureAt: string;
  arrivalAt: string;
  price: number;
  seatsAvailable: number;
};

type AgencyOption = {
  id: string;
  name: string;
};

type RouteOption = {
  origin: string;
  destination: string;
};

const normalizeRouteResult = (value: unknown): RouteResult | null => {
  if (!value || typeof value !== "object") return null;
  const route = value as Partial<RouteResult>;
  return {
    id: typeof route.id === "string" ? route.id : "",
    company: typeof route.company === "string" ? route.company : "",
    origin: typeof route.origin === "string" ? route.origin : "",
    destination: typeof route.destination === "string" ? route.destination : "",
    departureAt: typeof route.departureAt === "string" ? route.departureAt : "",
    arrivalAt: typeof route.arrivalAt === "string" ? route.arrivalAt : "",
    price: typeof route.price === "number" ? route.price : 0,
    seatsAvailable: typeof route.seatsAvailable === "number" ? route.seatsAvailable : 0
  };
};

const normalizeRouteResults = (value: unknown): RouteResult[] => {
  if (!Array.isArray(value)) return [];
  return value
    .map(normalizeRouteResult)
    .filter((route): route is RouteResult => route !== null && route.id.length > 0);
};

const normalizeAgencyNames = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];
  return value
    .map((agency) => {
      if (!agency || typeof agency !== "object") return "";
      const item = agency as Partial<AgencyOption>;
      return typeof item.name === "string" ? item.name : "";
    })
    .filter((name): name is string => name.length > 0)
    .sort((a, b) => a.localeCompare(b));
};

const normalizeCityOptions = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];
  return Array.from(
    new Set(
      value.flatMap((route) => {
        if (!route || typeof route !== "object") return [];
        const item = route as Partial<RouteOption>;
        return [item.origin, item.destination].filter(
          (city): city is string => typeof city === "string" && city.length > 0
        );
      })
    )
  ).sort((a, b) => a.localeCompare(b));
};

const toTimeLabel = (value: string) =>
  new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const toDateKey = (value: string) => {
  const date = new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const toHourMinuteValue = (value: string) => {
  const date = new Date(value);
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
};

export default function RouteSearchPage() {
  const [searchParams] = useSearchParams();
  const [searched, setSearched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingFilters, setIsLoadingFilters] = useState(true);
  const [error, setError] = useState("");
  const [results, setResults] = useState<RouteResult[]>([]);
  const [allTrips, setAllTrips] = useState<RouteResult[]>([]);
  const [agencyOptions, setAgencyOptions] = useState<string[]>([]);
  const [routeOptions, setRouteOptions] = useState<string[]>([]);
  const [origin, setOrigin] = useState(searchParams.get("origin") || "");
  const [destination, setDestination] = useState(searchParams.get("destination") || "");
  const [travelDate, setTravelDate] = useState(searchParams.get("date") || today);
  const [busCompany, setBusCompany] = useState(searchParams.get("company") || "");
  const [departure, setDeparture] = useState(searchParams.get("departure") || "");

  const cityOptions = useMemo(
    () =>
      routeOptions.length > 0
        ? routeOptions
        : Array.from(
            new Set(allTrips.flatMap((trip) => [trip.origin, trip.destination]).filter(Boolean))
          ).sort((a, b) => a.localeCompare(b)),
    [routeOptions, allTrips]
  );

  const busCompanies = useMemo(
    () =>
      agencyOptions.length > 0
        ? agencyOptions
        : Array.from(new Set(allTrips.map((row) => row.company).filter(Boolean))).sort((a, b) => a.localeCompare(b)),
    [agencyOptions, allTrips]
  );

  const hasSingleCompany = busCompanies.length === 1;

  const departureOptions = useMemo(() => {
    return Array.from(
      new Set(
        allTrips
          .filter((trip) => (busCompany ? trip.company === busCompany : true))
          .filter((trip) => (origin ? trip.origin === origin : true))
          .filter((trip) => (destination ? trip.destination === destination : true))
          .filter((trip) => (travelDate ? toDateKey(trip.departureAt) === travelDate : true))
          .map((trip) => toHourMinuteValue(trip.departureAt))
      )
    ).sort((a, b) => a.localeCompare(b));
  }, [allTrips, busCompany, origin, destination, travelDate]);

  const filteredResults = useMemo(() => {
    return results.filter((row) => {
      if (busCompany && row.company !== busCompany) return false;
      if (departure && toHourMinuteValue(row.departureAt) !== departure) return false;
      return true;
    });
  }, [results, busCompany, departure]);

  const runSearch = async () => {
    setSearched(true);
    setIsLoading(true);
    setError("");
    try {
      const response = await api.get<RouteResult[]>("/public/routes", {
        params: {
          origin: origin || undefined,
          destination: destination || undefined,
          date: travelDate || undefined
        }
      });
      setResults(normalizeRouteResults(response.data));
    } catch {
      setResults([]);
      setError("Failed to load routes. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const loadFilterData = async () => {
      setIsLoadingFilters(true);
      try {
        const [tripsResponse, agenciesResponse, routeOptionsResponse] = await Promise.all([
          api.get<RouteResult[]>("/public/routes"),
          api.get<AgencyOption[]>("/public/agencies"),
          api.get<RouteOption[]>("/public/route-options")
        ]);
        setAllTrips(normalizeRouteResults(tripsResponse.data));
        setAgencyOptions(normalizeAgencyNames(agenciesResponse.data));
        setRouteOptions(normalizeCityOptions(routeOptionsResponse.data));
      } catch {
        setAllTrips([]);
        setAgencyOptions([]);
        setRouteOptions([]);
      } finally {
        setIsLoadingFilters(false);
      }
    };

    void loadFilterData();
  }, []);

  useEffect(() => {
    if (!searchParams.get("origin") && !searchParams.get("destination") && !searchParams.get("date")) {
      return;
    }
    void runSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (origin && !cityOptions.includes(origin)) {
      setOrigin("");
    }
    if (destination && !cityOptions.includes(destination)) {
      setDestination("");
    }
  }, [cityOptions, origin, destination]);

  useEffect(() => {
    if (departure && !departureOptions.includes(departure)) {
      setDeparture("");
    }
  }, [departureOptions, departure]);

  useEffect(() => {
    if (busCompanies.length === 1 && !busCompany) {
      setBusCompany(busCompanies[0]);
      return;
    }

    if (busCompany && !busCompanies.includes(busCompany)) {
      setBusCompany("");
    }
  }, [busCompanies, busCompany]);

  useEffect(() => {
    if (!origin || !destination || !travelDate) {
      return;
    }
    void runSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busCompany, origin, destination, travelDate, departure]);

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Route Search</h1>
      <Card>
        <div className="grid gap-2 md:grid-cols-6">
          <select className="rounded border bg-white p-2 text-slate-700" value={busCompany} onChange={(e) => setBusCompany(e.target.value)}>
            {!hasSingleCompany && <option value="">Choose Company</option>}
            {busCompanies.map((company) => (
              <option key={company} value={company}>
                {company}
              </option>
            ))}
          </select>
          <select className="rounded border bg-white p-2 text-slate-700" value={origin} onChange={(e) => setOrigin(e.target.value)}>
            <option value="">Origin</option>
            {cityOptions
              .filter((city) => city !== destination)
              .map((city) => (
              <option key={`origin-${city}`} value={city}>
                {city}
              </option>
              ))}
          </select>
          <select className="rounded border bg-white p-2 text-slate-700" value={destination} onChange={(e) => setDestination(e.target.value)}>
            <option value="">Destination</option>
            {cityOptions
              .filter((city) => city !== origin)
              .map((city) => (
              <option key={`dest-${city}`} value={city}>
                {city}
              </option>
              ))}
          </select>
          <input className="rounded border p-2" type="date" value={travelDate} onChange={(e) => setTravelDate(e.target.value)} min={today} />
          <select className="rounded border bg-white p-2 text-slate-700" value={departure} onChange={(e) => setDeparture(e.target.value)}>
            <option value="">Departure</option>
            {departureOptions.length === 0 ? (
              <option value="" disabled>No active departures</option>
            ) : (
              departureOptions.map((time) => (
                <option key={time} value={time}>
                  {time}
                </option>
              ))
            )}
          </select>
          <Button onClick={() => void runSearch()} disabled={isLoading || isLoadingFilters}>
            {isLoading ? "Searching..." : "Search"}
          </Button>
        </div>
      </Card>

      {searched && (
        <Card>
          {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left">
                <th>Bus</th><th>Departure</th><th>Price</th><th>Seats</th><th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredResults.map((row) => (
                <tr key={row.id} className="border-t">
                  <td>{row.company}</td>
                  <td>{toTimeLabel(row.departureAt)}</td>
                  <td>{row.price.toLocaleString()} RWF</td>
                  <td>{row.seatsAvailable}</td>
                  <td>
                    <Link to={`/seat-selection?tripId=${row.id}`}>
                      <Button variant="outline">Select Bus</Button>
                    </Link>
                  </td>
                </tr>
              ))}
              {!isLoading && !error && filteredResults.length === 0 && (
                <tr className="border-t">
                  <td colSpan={5} className="py-4 text-center text-[var(--muted)]">
                    No trips found for the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}















