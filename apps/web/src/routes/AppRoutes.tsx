import { Navigate, Route, Routes } from "react-router-dom";
import { RootLayout } from "@/components/layout/RootLayout";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";

import LandingPage from "@/pages/public/LandingPage";
import RouteSearchPage from "@/pages/public/RouteSearchPage";
import SeatSelectionPage from "@/pages/public/SeatSelectionPage";
import PassengerInfoPage from "@/pages/public/PassengerInfoPage";
import PaymentPage from "@/pages/public/PaymentPage";
import TicketConfirmationPage from "@/pages/public/TicketConfirmationPage";
import HowItWorksPage from "@/pages/public/HowItWorksPage";
import HelpPage from "@/pages/public/HelpPage";

import LoginPage from "@/pages/auth/LoginPage";
import RegisterPage from "@/pages/auth/RegisterPage";
import ForgotPasswordPage from "@/pages/auth/ForgotPasswordPage";

import PassengerDashboardPage from "@/pages/passenger/PassengerDashboardPage";
import PassengerTicketsPage from "@/pages/passenger/PassengerTicketsPage";
import PassengerTrackingPage from "@/pages/passenger/PassengerTrackingPage";
import PassengerProfilePage from "@/pages/passenger/PassengerProfilePage";
import PassengerPaymentsPage from "@/pages/passenger/PassengerPaymentsPage";
import PassengerReportsPage from "@/pages/passenger/PassengerReportsPage";

import AgencyDashboardPage from "@/pages/agency/AgencyDashboardPage";
import AgencyRoutesPage from "@/pages/agency/AgencyRoutesPage";
import AgencySchedulesPage from "@/pages/agency/AgencySchedulesPage";
import AgencyStationsPage from "@/pages/agency/AgencyStationsPage";
import AgencyFleetPage from "@/pages/agency/AgencyFleetPage";
import AgencyPricingPage from "@/pages/agency/AgencyPricingPage";
import AgencyPassengersPage from "@/pages/agency/AgencyPassengersPage";
import AgencyReportsPage from "@/pages/agency/AgencyReportsPage";
import AgencySettingsPage from "@/pages/agency/AgencySettingsPage";
import AgencyDriversPage from "@/pages/agency/AgencyDriversPage";
import AgencyStaffPage from "@/pages/agency/AgencyStaffPage";

import StaffDashboardPage from "@/pages/staff/StaffDashboardPage";
import StaffScannerPage from "@/pages/staff/StaffScannerPage";
import StaffBoardingPage from "@/pages/staff/StaffBoardingPage";
import StaffLogsPage from "@/pages/staff/StaffLogsPage";
import StaffReportsPage from "@/pages/staff/StaffReportsPage";
import StaffTimetablePage from "@/pages/staff/StaffTimetablePage";

import AdminDashboardPage from "@/pages/admin/AdminDashboardPage";
import AdminUsersPage from "@/pages/admin/AdminUsersPage";
import AdminAgenciesPage from "@/pages/admin/AdminAgenciesPage";
import AdminStationsPage from "@/pages/admin/AdminStationsPage";
import AdminPassengersPage from "@/pages/admin/AdminPassengersPage";
import AdminTripsPage from "@/pages/admin/AdminTripsPage";
import AdminPaymentsPage from "@/pages/admin/AdminPaymentsPage";
import AdminNotificationsPage from "@/pages/admin/AdminNotificationsPage";
import AdminCommissionsPage from "@/pages/admin/AdminCommissionsPage";
import AdminGainedFeesPage from "@/pages/admin/AdminGainedFeesPage";
import AdminReportsPage from "@/pages/admin/AdminReportsPage";
import AdminSettingsPage from "@/pages/admin/AdminSettingsPage";

export const AppRoutes = () => {
  return (
    <Routes>
      <Route element={<RootLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/book" element={<RouteSearchPage />} />
        <Route path="/routes" element={<RouteSearchPage />} />
        <Route path="/seat-selection" element={<SeatSelectionPage />} />
        <Route path="/passenger-info" element={<PassengerInfoPage />} />
        <Route path="/payment" element={<PaymentPage />} />
        <Route path="/ticket-confirmation" element={<TicketConfirmationPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/help" element={<HelpPage />} />
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/auth/register" element={<RegisterPage />} />
      </Route>

      <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />

      <Route element={<ProtectedRoute roles={["PASSENGER"]} />}>
        <Route path="/passenger" element={<DashboardLayout />}>
          <Route index element={<PassengerDashboardPage />} />
          <Route path="my-tickets" element={<PassengerTicketsPage />} />
          <Route path="tracking" element={<PassengerTrackingPage />} />
          <Route path="profile" element={<PassengerProfilePage />} />
          <Route path="payments" element={<PassengerPaymentsPage />} />
          <Route path="reports" element={<PassengerReportsPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={["AGENCY"]} />}>
        <Route path="/agency" element={<DashboardLayout />}>
          <Route index element={<AgencyDashboardPage />} />
          <Route path="routes" element={<AgencyRoutesPage />} />
          <Route path="schedules" element={<AgencySchedulesPage />} />
          <Route path="stations" element={<AgencyStationsPage />} />
          <Route path="fleet" element={<AgencyFleetPage />} />
          <Route path="drivers" element={<AgencyDriversPage />} />
          <Route path="staff" element={<AgencyStaffPage />} />
          <Route path="pricing" element={<AgencyPricingPage />} />
          <Route path="passengers" element={<AgencyPassengersPage />} />
          <Route path="reports" element={<AgencyReportsPage />} />
          <Route path="settings" element={<AgencySettingsPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={["STAFF"]} />}>
        <Route path="/staff" element={<DashboardLayout />}>
          <Route index element={<StaffDashboardPage />} />
          <Route path="timetable" element={<StaffTimetablePage />} />
          <Route path="scanner" element={<StaffScannerPage />} />
          <Route path="boarding" element={<StaffBoardingPage />} />
          <Route path="logs" element={<StaffLogsPage />} />
          <Route path="reports" element={<StaffReportsPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={["ADMIN"]} />}>
        <Route path="/admin" element={<DashboardLayout />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="agencies" element={<AdminAgenciesPage />} />
          <Route path="stations" element={<AdminStationsPage />} />
          <Route path="passengers" element={<AdminPassengersPage />} />
          <Route path="trips" element={<AdminTripsPage />} />
          <Route path="payments" element={<AdminPaymentsPage />} />
          <Route path="notifications" element={<AdminNotificationsPage />} />
          <Route path="commissions" element={<AdminCommissionsPage />} />
          <Route path="gained-fees" element={<AdminGainedFeesPage />} />
          <Route path="reports" element={<AdminReportsPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

