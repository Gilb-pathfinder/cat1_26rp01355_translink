import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/context/AuthProvider";
import { api } from "@/services/api";

type BranchContextValue = {
  branch: string;
  setBranch: (value: string) => void;
  options: string[];
  isLoading: boolean;
  isLocked: boolean;
};

type AgencySettingsResponse = {
  city?: string;
};

type AdminAgencyRow = {
  city?: string | null;
};

type PassengerTicketRouteRow = {
  trip?: {
    route?: {
      origin?: string | null;
      destination?: string | null;
    } | null;
  } | null;
};

type StaffDashboardResponse = {
  stationName?: string | null;
};

const DEFAULT_BRANCHES = ["Kigali", "Huye", "Rubavu", "Musanze"];

const BranchContext = createContext<BranchContextValue>({
  branch: DEFAULT_BRANCHES[0],
  setBranch: () => {},
  options: DEFAULT_BRANCHES,
  isLoading: false,
  isLocked: false
});

const normalizeBranch = (value?: string | null) => value?.trim() || "";
const normalizePassengerRoute = (ticket?: PassengerTicketRouteRow | null) => {
  const origin = ticket?.trip?.route?.origin?.trim() || "";
  const destination = ticket?.trip?.route?.destination?.trim() || "";
  return origin && destination ? `${origin} - ${destination}` : "";
};

export const BranchProvider = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  const [branch, setBranch] = useState(DEFAULT_BRANCHES[0]);
  const [options, setOptions] = useState<string[]>(DEFAULT_BRANCHES);
  const [isLoading, setIsLoading] = useState(false);
  const [isLocked, setIsLocked] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const applyOptions = (nextOptions: string[], nextBranch?: string, locked = false) => {
      if (cancelled) return;
      const safeOptions = nextOptions.length > 0 ? nextOptions : DEFAULT_BRANCHES;
      setOptions(safeOptions);
      setIsLocked(locked);
      setBranch((current) => {
        if (nextBranch && safeOptions.includes(nextBranch)) return nextBranch;
        if (safeOptions.includes(current)) return current;
        return safeOptions[0];
      });
    };

    const loadBranches = async () => {
      if (!user) {
        applyOptions(DEFAULT_BRANCHES, DEFAULT_BRANCHES[0], false);
        return;
      }

      if (user.role === "AGENCY") {
        setIsLoading(true);
        try {
          const response = await api.get<AgencySettingsResponse>("/agency/settings");
          const city = normalizeBranch(response.data.city) || DEFAULT_BRANCHES[0];
          applyOptions([city], city, true);
        } catch {
          applyOptions(DEFAULT_BRANCHES, DEFAULT_BRANCHES[0], false);
        } finally {
          if (!cancelled) setIsLoading(false);
        }
        return;
      }

      if (user.role === "ADMIN") {
        setIsLoading(true);
        try {
          const response = await api.get<AdminAgencyRow[] | { data?: AdminAgencyRow[] }>("/admin/agencies");
          const agencies = Array.isArray(response.data)
            ? response.data
            : Array.isArray(response.data?.data)
              ? response.data.data
              : [];
          const cities = Array.from(new Set(agencies.map((agency) => normalizeBranch(agency.city)).filter(Boolean)));
          const nextOptions = cities.length > 0 ? ["All Locations", ...cities] : ["All Locations", ...DEFAULT_BRANCHES];
          applyOptions(nextOptions, "All Locations", false);
        } catch {
          applyOptions(["All Locations", ...DEFAULT_BRANCHES], "All Locations", false);
        } finally {
          if (!cancelled) setIsLoading(false);
        }
        return;
      }

      if (user.role === "STAFF") {
        setIsLoading(true);
        try {
          const response = await api.get<StaffDashboardResponse>("/staff/dashboard");
          const stationName = normalizeBranch(response.data.stationName) || DEFAULT_BRANCHES[0];
          applyOptions([stationName], stationName, true);
        } catch {
          applyOptions(DEFAULT_BRANCHES, DEFAULT_BRANCHES[0], false);
        } finally {
          if (!cancelled) setIsLoading(false);
        }
        return;
      }

      if (user.role === "PASSENGER") {
        setIsLoading(true);
        try {
          const response = await api.get<PassengerTicketRouteRow[] | { data?: PassengerTicketRouteRow[] }>("/passenger/my-tickets");
          const tickets = Array.isArray(response.data)
            ? response.data
            : Array.isArray(response.data?.data)
              ? response.data.data
              : [];
          const routes = Array.from(new Set(tickets.map((ticket) => normalizePassengerRoute(ticket)).filter(Boolean)));
          const nextOptions = routes.length > 0 ? ["All Routes", ...routes] : ["All Routes"];
          applyOptions(nextOptions, "All Routes", false);
        } catch {
          applyOptions(["All Routes"], "All Routes", false);
        } finally {
          if (!cancelled) setIsLoading(false);
        }
        return;
      }

      applyOptions(DEFAULT_BRANCHES, DEFAULT_BRANCHES[0], false);
    };

    void loadBranches();

    return () => {
      cancelled = true;
    };
  }, [user]);

  const value = useMemo(
    () => ({ branch, setBranch, options, isLoading, isLocked }),
    [branch, options, isLoading, isLocked]
  );

  return <BranchContext.Provider value={value}>{children}</BranchContext.Provider>;
};

export const useBranch = () => useContext(BranchContext);
