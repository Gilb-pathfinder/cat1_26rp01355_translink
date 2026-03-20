import { createContext, useContext } from "react";
import { useAuth } from "@/context/AuthProvider";

type RolesContextValue = {
  role: string;
  is: (value: string) => boolean;
};

const RolesContext = createContext<RolesContextValue>({
  role: "PASSENGER",
  is: (_value: string) => false
});

export const RolesProvider = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  const role = user?.role || "PASSENGER";
  return (
    <RolesContext.Provider value={{ role, is: (value: string) => role === value }}>
      {children}
    </RolesContext.Provider>
  );
};

export const useRoles = () => useContext(RolesContext);
