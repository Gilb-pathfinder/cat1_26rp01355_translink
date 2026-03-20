import { createContext, useContext, useState } from "react";

const WorkShiftContext = createContext({
  shift: "Morning",
  setShift: (_v: string) => {}
});

export const WorkShiftProvider = ({ children }: { children: React.ReactNode }) => {
  const [shift, setShift] = useState("Morning");
  return <WorkShiftContext.Provider value={{ shift, setShift }}>{children}</WorkShiftContext.Provider>;
};

export const useWorkShift = () => useContext(WorkShiftContext);
