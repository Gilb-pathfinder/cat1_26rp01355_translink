import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClientProvider } from "react-query";
import App from "./App";
import "./styles/globals.css";
import { queryClient } from "@/lib/queryClient";
import { AuthProvider } from "@/context/AuthProvider";
import { RolesProvider } from "@/context/RolesProvider";
import { LanguageProvider } from "@/context/LanguageProvider";
import { BranchProvider } from "@/context/BranchProvider";
import { WorkShiftProvider } from "@/context/WorkShiftProvider";
import { CurrencyProvider } from "@/context/CurrencyProvider";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <RolesProvider>
            <LanguageProvider>
              <BranchProvider>
                <WorkShiftProvider>
                  <CurrencyProvider>
                    <App />
                  </CurrencyProvider>
                </WorkShiftProvider>
              </BranchProvider>
            </LanguageProvider>
          </RolesProvider>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>
);
