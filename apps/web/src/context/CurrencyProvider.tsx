import { createContext, useContext, useState } from "react";

const CurrencyContext = createContext({
  currency: "RWF",
  setCurrency: (_v: string) => {}
});

export const CurrencyProvider = ({ children }: { children: React.ReactNode }) => {
  const [currency, setCurrency] = useState("RWF");
  return <CurrencyContext.Provider value={{ currency, setCurrency }}>{children}</CurrencyContext.Provider>;
};

export const useCurrency = () => useContext(CurrencyContext);
