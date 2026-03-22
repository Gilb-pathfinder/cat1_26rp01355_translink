import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import type { UserRole } from "@/types/auth";
import type { Language } from "@/types/language";
import { useAuth } from "@/context/AuthProvider";
import { useBranch } from "@/context/BranchProvider";
import { useLanguage } from "@/context/LanguageProvider";
import { api } from "@/services/api";
import type { AdminNotification, AdminNotificationsResponse } from "@/types/notifications";
import { Bell, Globe, Menu, Search, User, X } from "lucide-react";

const menuByRole: Record<UserRole, { to: string; labelKey: string }[]> = {
  PASSENGER: [
    { to: "/passenger", labelKey: "dashboard" },
    { to: "/passenger/my-tickets", labelKey: "myTickets" },
    { to: "/passenger/tracking", labelKey: "tracking" },
    { to: "/passenger/profile", labelKey: "profile" },
    { to: "/passenger/payments", labelKey: "payments" },
    { to: "/passenger/reports", labelKey: "reports" }
  ],
  AGENCY: [
    { to: "/agency", labelKey: "dashboard" },
    { to: "/agency/routes", labelKey: "routes" },
    { to: "/agency/schedules", labelKey: "schedules" },
    { to: "/agency/stations", labelKey: "stations" },
    { to: "/agency/fleet", labelKey: "fleet" },
    { to: "/agency/drivers", labelKey: "drivers" },
    { to: "/agency/staff", labelKey: "staff" },
    { to: "/agency/pricing", labelKey: "pricing" },
    { to: "/agency/passengers", labelKey: "passengers" },
    { to: "/agency/reports", labelKey: "reports" },
    { to: "/agency/settings", labelKey: "settings" }
  ],
  STAFF: [
    { to: "/staff", labelKey: "dashboard" },
    { to: "/staff/timetable", labelKey: "schedules" },
    { to: "/staff/scanner", labelKey: "scanner" },
    { to: "/staff/boarding", labelKey: "boarding" },
    { to: "/staff/logs", labelKey: "logs" },
    { to: "/staff/reports", labelKey: "reports" }
  ],
  ADMIN: [
    { to: "/admin", labelKey: "dashboard" },
    { to: "/admin/users", labelKey: "users" },
    { to: "/admin/agencies", labelKey: "agencies" },
    { to: "/admin/stations", labelKey: "stations" },
    { to: "/admin/passengers", labelKey: "passengers" },
    { to: "/admin/trips", labelKey: "trips" },
    { to: "/admin/payments", labelKey: "payments" },
    { to: "/admin/notifications", labelKey: "notifications" },
    { to: "/admin/commissions", labelKey: "commissions" },
    { to: "/admin/gained-fees", labelKey: "gainedFees" },
    { to: "/admin/reports", labelKey: "reports" },
    { to: "/admin/settings", labelKey: "settings" }
  ]
};

const labelByLang: Record<Language, Record<string, string>> = {
  en: {
    panel: "Panel",
    dashboard: "Dashboard",
    myTickets: "My Tickets",
    tracking: "Track Bus",
    profile: "Profile",
    myAccount: "My Account",
    payments: "Payment History",
    reports: "Reports",
    routes: "Routes",
    schedules: "Trip Timetable",
    fleet: "Bus Management",
    drivers: "Drivers",
    stations: "Stations",
    staff: "Staff",
    pricing: "Pricing",
    passengers: "Passengers",
    settings: "Settings",
    messages: "Messages",
    scanner: "QR Scanner",
    boarding: "Boarding",
    logs: "Boarding Logs",
    users: "Users",
    agencies: "Agencies",
    trips: "Trips",
    notifications: "Notifications",
    commissions: "Service Charges",
    gainedFees: "Gained Fees",
    welcome: "Welcome",
    logout: "Log out",
    searchMenu: "Search menu...",
    searchUsers: "Search users, trips, agencies...",
    notificationDropdownTitle: "Notifications",
    noNotifications: "No notifications",
    viewAllNotifications: "View all"
  },
  rw: {
    panel: "Agasanduku",
    dashboard: "Ikibaho",
    myTickets: "Tike zanjye",
    tracking: "Gukurikirana Bisi",
    profile: "Umwirondoro",
    payments: "Amateka y'ishyura",
    reports: "Raporo",
    myAccount: "Konti yanjye",
    routes: "Inzira",
    schedules: "Trip Timetable",
    fleet: "Bus Management",
    drivers: "Abashoferi",
    stations: "Sitasiya",
    staff: "Abakozi",
    pricing: "Ibiciro",
    passengers: "Abagenzi",
    settings: "Igenamiterere",
    messages: "Ubutumwa",
    scanner: "Gusoma QR",
    boarding: "Kwinjira kuri Bisi",
    logs: "Ibyanditswe byubwinjiriro",
    users: "Abakoresha",
    agencies: "Ibigo",
    trips: "Ingendo",
    notifications: "Amatangazo",
    commissions: "Service Charges",
    gainedFees: "Amafaranga Yinjijwe",
    welcome: "Muraho",
    logout: "Sohoka",
    searchMenu: "Shakisha menu...",
    searchUsers: "Shakisha abakoresha, ingendo, ibigo...",
    notificationDropdownTitle: "Amatangazo",
    noNotifications: "Nta matangazo mashya",
    viewAllNotifications: "Reba byose"
  },
  fr: {
    panel: "Espace",
    dashboard: "Tableau de bord",
    myTickets: "Mes billets",
    tracking: "Suivre le bus",
    profile: "Profil",
    payments: "Historique des paiements",
    reports: "Rapports",
    myAccount: "Mon compte",
    routes: "Itineraires",
    schedules: "Trip Timetable",
    fleet: "Bus Management",
    drivers: "Conducteurs",
    stations: "Stations",
    staff: "Personnel",
    pricing: "Tarification",
    passengers: "Passagers",
    settings: "Parametres",
    messages: "Messages",
    scanner: "Scanner QR",
    boarding: "Embarquement",
    logs: "Journaux dembarquement",
    users: "Utilisateurs",
    agencies: "Agences",
    trips: "Voyages",
    notifications: "Notifications",
    commissions: "Service Charges",
    gainedFees: "Gained Fees",
    welcome: "Bienvenue",
    logout: "Deconnexion",
    searchMenu: "Chercher un menu...",
    searchUsers: "Chercher utilisateurs, voyages, agences...",
    notificationDropdownTitle: "Notifications",
    noNotifications: "Pas de notifications",
    viewAllNotifications: "Voir tout"
  }
};

export const DashboardLayout = () => {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const { branch, setBranch, options: branchOptions, isLoading: isBranchLoading, isLocked: isBranchLocked } = useBranch();
  const { language, setLanguage } = useLanguage();
  const navigate = useNavigate();
  const [menuQuery, setMenuQuery] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [adminNotifications, setAdminNotifications] = useState<AdminNotification[]>([]);
  const [adminNotificationStats, setAdminNotificationStats] = useState({ unread: 0, actionRequired: 0, resolvedToday: 0 });
  const notificationsRef = useRef<HTMLDivElement | null>(null);
  const mobileUserMenuRef = useRef<HTMLDivElement | null>(null);
  const desktopUserMenuRef = useRef<HTMLDivElement | null>(null);
  if (!user) return null;

  const isAgency = user.role === "AGENCY";
  const roleLabelByLang: Record<Language, Record<UserRole, string>> = {
    en: { PASSENGER: "Passenger", AGENCY: "Agency", STAFF: "Staff", ADMIN: "Admin" },
    rw: { PASSENGER: "Umugenzi", AGENCY: "Ikigo", STAFF: "Abakozi", ADMIN: "Admin" },
    fr: { PASSENGER: "Passager", AGENCY: "Agence", STAFF: "Personnel", ADMIN: "Admin" }
  };
  const roleLabel = roleLabelByLang[language][user.role];

  const items = menuByRole[user.role].map((item) => ({
    to: item.to,
    label: labelByLang[language][item.labelKey] ?? item.labelKey
  }));

  const filteredItems = useMemo(
    () => items.filter((item) => item.label.toLowerCase().includes(menuQuery.trim().toLowerCase())),
    [items, menuQuery]
  );
  const hideDashboardWelcome = ((user.role === "AGENCY" && pathname.startsWith("/agency")) || (user.role === "ADMIN" && pathname.startsWith("/admin")) || (user.role === "STAFF" && pathname.startsWith("/staff")) || (user.role === "PASSENGER" && pathname.startsWith("/passenger")));

  const profilePathByRole: Record<UserRole, string> = {
    PASSENGER: "/passenger/profile",
    AGENCY: "/agency/settings",
    STAFF: "/staff",
    ADMIN: "/admin/settings"
  };

  const settingsPathByRole: Record<UserRole, string> = {
    PASSENGER: "/passenger/profile",
    AGENCY: "/agency/settings",
    STAFF: "/staff",
    ADMIN: "/admin/settings"
  };

  const messagesPathByRole: Record<UserRole, string> = {
    PASSENGER: "/passenger/profile",
    AGENCY: "/agency/settings",
    STAFF: "/staff",
    ADMIN: "/admin/settings"
  };

  const unreadNotificationsCount = user.role === "ADMIN" ? adminNotificationStats.unread : 0;

  useEffect(() => {
    if (user.role !== "ADMIN") return;

    const loadAdminNotifications = async () => {
      try {
        const response = await api.get<AdminNotificationsResponse>("/admin/notifications");
        setAdminNotifications(response.data.notifications || []);
        setAdminNotificationStats(response.data.stats || { unread: 0, actionRequired: 0, resolvedToday: 0 });
      } catch {
        setAdminNotifications([]);
        setAdminNotificationStats({ unread: 0, actionRequired: 0, resolvedToday: 0 });
      }
    };

    void loadAdminNotifications();
  }, [user.role]);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (notificationsRef.current && !notificationsRef.current.contains(target)) {
        setNotificationsOpen(false);
      }
      const insideMobileUserMenu = mobileUserMenuRef.current?.contains(target) ?? false;
      const insideDesktopUserMenu = desktopUserMenuRef.current?.contains(target) ?? false;
      if (!insideMobileUserMenu && !insideDesktopUserMenu) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  const LanguagePicker = () => {
    const languageLabel = language === "rw" ? "Kinyarwanda" : language === "fr" ? "French" : "English";
    return (
      <details className="relative">
        <summary className="list-none rounded-lg p-2 hover:bg-slate-100" aria-label="Language">
          <Globe size={18} />
          <span className="sr-only">{languageLabel}</span>
        </summary>
        <div className="absolute right-0 z-30 mt-2 w-[min(14rem,calc(100vw-1.5rem))] max-w-[calc(100vw-1.5rem)] rounded-xl border border-[#c6d7cc] bg-white p-2 shadow-lg sm:w-48 sm:max-w-none">
          <p className="border-b border-[#e1ebe5] px-2 pb-2 text-sm font-semibold text-slate-800">Language</p>
          <div className="mt-2 grid gap-1 text-sm text-slate-700">
            {([
              { id: "en", label: "English" },
              { id: "rw", label: "Kinyarwanda" },
              { id: "fr", label: "French" }
            ] as const).map((opt) => (
              <button
                key={opt.id}
                className={`rounded-lg px-2 py-1.5 text-left hover:bg-slate-100 ${language === opt.id ? "bg-[#e8f6ee] font-semibold" : ""}`}
                onClick={() => setLanguage(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </details>
    );
  };

  const NotificationsDropdown = () => {
    const alerts = adminNotifications.slice(0, 4);

    return (
      <div className="relative" ref={notificationsRef}>
        <button
          type="button"
          className="relative rounded-lg p-2 hover:bg-slate-100"
          aria-label="Notifications"
          onClick={() => setNotificationsOpen((prev) => !prev)}
        >
          <Bell size={18} />
          {unreadNotificationsCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 rounded-full bg-[#1f6a52] px-1.5 text-[10px] font-semibold text-white">
              {unreadNotificationsCount}
            </span>
          )}
        </button>
        {notificationsOpen && (
          <div className="absolute right-0 z-30 mt-2 w-[min(16rem,calc(100vw-1.5rem))] max-w-[calc(100vw-1.5rem)] rounded-xl border border-[#c6d7cc] bg-white p-2 shadow-lg sm:w-72 sm:max-w-none">
            <p className="border-b border-[#e1ebe5] px-2 pb-2 text-sm font-semibold text-slate-800">
              {labelByLang[language].notificationDropdownTitle}
            </p>
            {user.role !== "ADMIN" ? (
              <p className="px-2 py-3 text-sm text-slate-600">{labelByLang[language].noNotifications}</p>
            ) : (
              <>
                {alerts.length === 0 ? (
                  <p className="px-2 py-3 text-sm text-slate-600">{labelByLang[language].noNotifications}</p>
                ) : (
                  <div className="mt-2 space-y-2">
                    {alerts.map((alert) => (
                      <div key={alert.id} className="rounded-xl border border-[#d7e3db] bg-[#f8fbf9] px-3 py-2">
                        <p className="text-sm font-semibold text-slate-900">{alert.title}</p>
                        <p className="mt-1 text-xs text-[var(--muted)]">{alert.detail}</p>
                        <div className="mt-1 flex items-center justify-between gap-2">
                          <span className="text-[10px] font-medium text-[var(--primary)]">{alert.type}</span>
                          <span className="text-[10px] text-slate-500">{alert.time}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="mt-3 px-2">
                  <Link
                    to="/admin/notifications"
                    className="inline-flex w-full items-center justify-center rounded-lg bg-[var(--primary)] px-3 py-2 text-xs font-semibold text-white hover:opacity-95"
                    onClick={() => setNotificationsOpen(false)}
                  >
                    {labelByLang[language].viewAllNotifications}
                  </Link>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={`grid h-screen overflow-hidden grid-cols-1 gap-0 ${
        isAgency ? "lg:grid-cols-[208px_minmax(0,1fr)]" : "lg:grid-cols-[208px_minmax(0,1fr)]"
      }`}
    >
      {mobileNavOpen && (
        <>
          <button
            className="fixed inset-0 z-40 bg-slate-900/30 lg:hidden"
            aria-label="Close menu overlay"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside
            className={`fixed inset-y-0 left-0 z-50 flex h-screen ${
              isAgency ? "w-[208px]" : "w-[208px]"
            } flex-col overflow-hidden border-r border-[#c6d7cc] bg-white ${isAgency ? "p-3.5" : "p-4"} shadow-xl lg:hidden`}
          >
            <div className={`${isAgency ? "mb-2" : "mb-2"} flex items-start justify-between`}>
              <div>
                <Link to="/" onClick={() => setMobileNavOpen(false)}>
                  <div className="flex items-center gap-2">
                    <img
                      src="/images/logoo2.png"
                      alt="TransLink logo"
                      className={isAgency ? "h-16 w-auto" : "h-20 w-auto"}
                    />
                  </div>
                </Link>
              </div>
              <button
                className="rounded-lg p-2 text-slate-700 hover:bg-slate-100"
                aria-label="Close menu"
                onClick={() => setMobileNavOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex min-h-0 flex-1 flex-col">
              <label className={`flex items-center gap-2 rounded-xl border border-[#c6d7cc] bg-white px-3 ${isAgency ? "mb-2.5 py-1.5" : "mb-3 py-2"}`}>
                <Search size={15} className="text-slate-500" />
                <input
                  value={menuQuery}
                  onChange={(e) => setMenuQuery(e.target.value)}
                  className="w-full border-none bg-transparent text-sm outline-none"
                  placeholder={labelByLang[language].searchMenu}
                />
              </label>

              <div className={`flex-1 min-h-0 overflow-y-auto pb-3 pr-1 ${isAgency ? "space-y-1" : "space-y-1.5"}`}>
                {filteredItems.map((item) => {
                  const isRoot = item.to === "/passenger" || item.to === "/agency" || item.to === "/staff" || item.to === "/admin";
                  return (
                    <NavLink
                      key={`mobile-${item.to}`}
                      to={item.to}
                      end={isRoot}
                      onClick={() => setMobileNavOpen(false)}
                      className={({ isActive }) =>
                        `block rounded-xl px-3.5 ${isAgency ? "py-2" : "py-2.5"} text-sm font-medium transition ${isActive ? "bg-[#e5f4ea] text-[var(--primary)]" : "text-slate-700 hover:bg-slate-100"}`
                      }
                    >
                      {item.label}
                    </NavLink>
                  );
                })}
                {filteredItems.length === 0 && <p className="px-2 py-1 text-sm text-slate-500">No menu found.</p>}
              </div>
            </div>

            <button
              className={`mt-auto w-full rounded-xl border border-red-200 px-3.5 ${isAgency ? "py-1.5" : "py-2"} text-left text-sm font-medium text-red-600 hover:bg-red-50`}
              onClick={logout}
            >
              {labelByLang[language].logout}
            </button>
          </aside>
        </>
      )}

      <aside
        className={`hidden h-screen flex-col overflow-hidden rounded-none border border-[#c6d7cc] bg-white/95 ${isAgency ? "p-4" : "p-5"} shadow-sm lg:flex`}
      >
        <div className={isAgency ? "mb-2" : "mb-2"}>
          <Link to="/">
            <div className="flex items-center gap-2">
                <img
                  src="/images/logoo2.png"
                  alt="TransLink logo"
                  className={isAgency ? "h-16 w-auto" : "h-20 w-auto"}
                />
            </div>
          </Link>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <label className={`flex items-center gap-2 rounded-xl border border-[#c6d7cc] bg-white px-3 ${isAgency ? "mb-3 py-1.5" : "mb-4 py-2"}`}>
            <Search size={15} className="text-slate-500" />
            <input
              value={menuQuery}
              onChange={(e) => setMenuQuery(e.target.value)}
              className="w-full border-none bg-transparent text-sm outline-none"
              placeholder={labelByLang[language].searchMenu}
            />
          </label>

          <div className={`flex-1 min-h-0 overflow-y-auto pb-3 pr-1 ${isAgency ? "space-y-1" : "space-y-1.5"}`}>
            {filteredItems.map((item) => {
              const isRoot = item.to === "/passenger" || item.to === "/agency" || item.to === "/staff" || item.to === "/admin";
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={isRoot}
                  onClick={() => setMobileNavOpen(false)}
                  className={({ isActive }) =>
                    `block rounded-xl px-3.5 ${isAgency ? "py-2" : "py-2.5"} text-sm font-medium transition ${isActive ? "bg-[#e5f4ea] text-[var(--primary)]" : "text-slate-700 hover:bg-slate-100"}`
                  }
                >
                  {item.label}
                </NavLink>
              );
            })}
            {filteredItems.length === 0 && <p className="px-2 py-1 text-sm text-slate-500">No menu found.</p>}
          </div>
        </div>

        <button
          className={`mt-auto rounded-xl border border-red-200 px-3.5 ${isAgency ? "py-1.5" : "py-2"} text-left text-sm font-medium text-red-600 hover:bg-red-50`}
          onClick={logout}
        >
          {labelByLang[language].logout}
        </button>
      </aside>

      <section className="min-w-0 h-screen overflow-hidden rounded-none border border-[#c6d7cc] bg-white/95 shadow-sm flex flex-col">
        <header className="sticky top-0 z-10 shrink-0 rounded-none border-b border-[#d7e3db] bg-[#f7faf8]/95 backdrop-blur">
          <div className={`${isAgency ? "px-2.5 py-2 sm:px-4" : "px-3 py-3 sm:px-5"}`}>
            <div className={`flex flex-col ${isAgency ? "gap-2" : "gap-3"} lg:flex-row lg:items-center`}>
              <div className="flex items-center justify-between gap-3 lg:hidden">
                <button
                  className="rounded-lg p-1.5 text-slate-700 hover:bg-slate-100"
                  aria-label="Toggle menu"
                  onClick={() => setMobileNavOpen((prev) => !prev)}
                >
                  <Menu size={18} />
                </button>
                <p className="text-xs uppercase tracking-wide text-[var(--muted)]">
                  {roleLabel} {labelByLang[language].panel}
                </p>

                <div className="flex shrink-0 items-center justify-end gap-2 text-slate-700 sm:gap-3">
                  <LanguagePicker />

                  <NotificationsDropdown />

                  <div className="relative" ref={mobileUserMenuRef}>
                    <button
                      type="button"
                      className="rounded-lg p-2 hover:bg-slate-100"
                      aria-label="User menu"
                      onClick={() => setUserMenuOpen((prev) => !prev)}
                    >
                      <User size={18} />
                    </button>
                    {userMenuOpen && (
                      <div className="absolute right-0 mt-2 w-56 rounded-xl border border-[#c6d7cc] bg-white p-2 shadow-lg">
                        <p className="border-b border-[#e1ebe5] px-2 pb-2 text-sm font-semibold text-slate-800">
                          {labelByLang[language].myAccount}
                        </p>
                        <div className="mt-2 grid gap-1 text-sm text-slate-700">
                          <button
                            className="rounded-lg px-2 py-1.5 text-left hover:bg-slate-100"
                            onClick={() => {
                              setUserMenuOpen(false);
                              navigate(profilePathByRole[user.role]);
                            }}
                          >
                            {labelByLang[language].profile}
                          </button>
                          <button
                            className="rounded-lg px-2 py-1.5 text-left hover:bg-slate-100"
                            onClick={() => {
                              setUserMenuOpen(false);
                              navigate(settingsPathByRole[user.role]);
                            }}
                          >
                            {labelByLang[language].settings}
                          </button>
                          <button
                            className="rounded-lg px-2 py-1.5 text-left hover:bg-slate-100"
                            onClick={() => {
                              setUserMenuOpen(false);
                              navigate(messagesPathByRole[user.role]);
                            }}
                          >
                            {labelByLang[language].messages}
                          </button>
                          <button
                            className="rounded-lg px-2 py-1.5 text-left text-red-600 hover:bg-red-50"
                            onClick={logout}
                          >
                            {labelByLang[language].logout}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <p className="hidden shrink-0 text-xs uppercase tracking-wide text-[var(--muted)] lg:block">
                {roleLabel} {labelByLang[language].panel}
              </p>

              <div className="grid min-w-0 grid-cols-2 items-center gap-2 lg:flex lg:flex-1">
                <div className="min-w-0 lg:flex-1">
                  <select
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    disabled={isBranchLoading || isBranchLocked}
                    className={`w-full rounded-xl border border-[#2f6350] bg-white ${isAgency ? "px-3 py-1.5 text-sm" : "px-4 py-2 text-sm"} text-slate-700 outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500`}
                  >
                    {isBranchLoading ? (
                      <option>Loading...</option>
                    ) : (
                      branchOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <label
                  className={`flex min-w-0 items-center gap-2 rounded-xl border border-[#2f6350] bg-white px-3 ${isAgency ? "py-1.5" : "py-2"} lg:ml-2 lg:mt-0 lg:w-[360px] lg:flex-none xl:w-[420px]`}
                >
                  <Search size={17} className="shrink-0 text-slate-500" />
                  <input
                    className="w-full min-w-0 border-none bg-transparent text-sm outline-none"
                    placeholder={labelByLang[language].searchUsers}
                  />
                </label>
              </div>
              <div className="hidden w-full shrink-0 items-center justify-end gap-2 pt-1 text-slate-700 sm:gap-3 lg:ml-2 lg:flex lg:w-auto lg:pt-0">
                <LanguagePicker />

                <NotificationsDropdown />

                <div className="relative" ref={desktopUserMenuRef}>
                  <button
                    type="button"
                    className="rounded-lg p-2 hover:bg-slate-100"
                    aria-label="User menu"
                    onClick={() => setUserMenuOpen((prev) => !prev)}
                  >
                    <User size={18} />
                  </button>
                  {userMenuOpen && (
                    <div className="absolute right-0 mt-2 w-56 rounded-xl border border-[#c6d7cc] bg-white p-2 shadow-lg">
                      <p className="border-b border-[#e1ebe5] px-2 pb-2 text-sm font-semibold text-slate-800">
                        {labelByLang[language].myAccount}
                      </p>
                      <div className="mt-2 grid gap-1 text-sm text-slate-700">
                        <button
                          className="rounded-lg px-2 py-1.5 text-left hover:bg-slate-100"
                          onClick={() => {
                            setUserMenuOpen(false);
                            navigate(profilePathByRole[user.role]);
                          }}
                        >
                          {labelByLang[language].profile}
                        </button>
                        <button
                          className="rounded-lg px-2 py-1.5 text-left hover:bg-slate-100"
                          onClick={() => {
                            setUserMenuOpen(false);
                            navigate(settingsPathByRole[user.role]);
                          }}
                        >
                          {labelByLang[language].settings}
                        </button>
                        <button
                          className="rounded-lg px-2 py-1.5 text-left hover:bg-slate-100"
                          onClick={() => {
                            setUserMenuOpen(false);
                            navigate(messagesPathByRole[user.role]);
                          }}
                        >
                          {labelByLang[language].messages}
                        </button>
                        <button
                          className="rounded-lg px-2 py-1.5 text-left text-red-600 hover:bg-red-50"
                          onClick={logout}
                        >
                          {labelByLang[language].logout}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </header>

        <div className={`flex-1 overflow-y-auto ${isAgency ? "px-3 pb-3 pt-5 sm:px-4 sm:pb-4 sm:pt-6" : "px-3 pb-3 pt-5 sm:px-5 sm:pb-5 sm:pt-6"}`}>
          {!hideDashboardWelcome && (
            <header className={`border-b border-[#d7e3db] ${isAgency ? "mb-3 pb-2" : "mb-4 pb-3"}`}>
              <p className="text-xs uppercase tracking-wide text-[var(--muted)]">{roleLabel}</p>
              <h1 className={isAgency ? "text-2xl font-extrabold text-slate-900 sm:text-3xl" : "text-3xl font-extrabold text-slate-900 sm:text-4xl"}>
                {labelByLang[language].welcome}, {user.fullName}
              </h1>
            </header>
          )}
          <Outlet />
        </div>
      </section>
    </div>
  );
};




































