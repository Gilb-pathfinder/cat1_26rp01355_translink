import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { useLanguage } from "@/context/LanguageProvider";
import { api } from "@/services/api";

const navItemsByLang: Record<string, { to: string; label: string }[]> = {
  en: [
    { to: "/", label: "Home" },
    { to: "/routes", label: "Routes" },
    { to: "/track-bus", label: "Track Bus" },
    { to: "/help", label: "Help" },
    { to: "/book", label: "Book Ticket" }
  ],
  rw: [
    { to: "/", label: "Urugo" },
    { to: "/routes", label: "Inzira" },
    { to: "/track-bus", label: "Gukurikirana Bisi" },
    { to: "/help", label: "Ubufasha" },
    { to: "/book", label: "Bika Tike" }
  ],
  fr: [
    { to: "/", label: "Accueil" },
    { to: "/routes", label: "Itineraires" },
    { to: "/track-bus", label: "Suivre le bus" },
    { to: "/help", label: "Aide" },
    { to: "/book", label: "Reserver un ticket" }
  ]
};

type PublicPlatformSettings = {
  platformName: string;
  logoUrl: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroBackgroundImageUrl: string;
  supportEmail: string;
  supportPhone: string;
  supportWhatsapp: string;
  contactAddress: string;
  defaultCurrency: string;
  defaultCountry: string;
  defaultCity: string;
  appStoreUrl: string;
  playStoreUrl: string;
  aboutPageUrl: string;
  blogUrl: string;
  faqUrl: string;
  supportPageUrl: string;
  assistantBadge: string;
  assistantTitle: string;
  assistantPanelTitle: string;
  assistantPlaceholder: string;
};

const defaultPlatformSettings: PublicPlatformSettings = {
  platformName: "TransLink Rwanda",
  logoUrl: "",
  heroEyebrow: "Smart Online Bus Ticketing System",
  heroTitle: "Travel Across Rwanda Easily",
  heroSubtitle: "Book your bus ticket in seconds with TransLink Rwanda.",
  heroBackgroundImageUrl: "",
  supportEmail: "support@translink.rw",
  supportPhone: "+250 788 123 456",
  supportWhatsapp: "+250 788 123 456",
  contactAddress: "Kigali, Rwanda",
  defaultCurrency: "RWF",
  defaultCountry: "Rwanda",
  defaultCity: "Kigali",
  appStoreUrl: "",
  playStoreUrl: "",
  aboutPageUrl: "/about",
  blogUrl: "/blog",
  faqUrl: "/help",
  supportPageUrl: "/help",
  assistantBadge: "AI Powered",
  assistantTitle: "Smart booking assistant",
  assistantPanelTitle: "Smart trip help",
  assistantPlaceholder: "Ask about routes, seats, or payment"
};

export const RootLayout = () => {
  const { pathname } = useLocation();
  const isHomePage = pathname === "/";
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { language } = useLanguage();
  const navItems = navItemsByLang[language] ?? navItemsByLang.en;
  const [platformSettings, setPlatformSettings] = useState<PublicPlatformSettings>(defaultPlatformSettings);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const loadPlatformSettings = async () => {
      try {
        const response = await api.get<PublicPlatformSettings>("/public/platform-settings");
        setPlatformSettings({ ...defaultPlatformSettings, ...response.data });
      } catch {
        setPlatformSettings(defaultPlatformSettings);
      }
    };

    void loadPlatformSettings();
  }, []);

  useEffect(() => {
    document.title = platformSettings.platformName;

    const iconHref = platformSettings.logoUrl || "/images/logoo2.png";
    let iconLink = document.querySelector("link[rel='icon']") as HTMLLinkElement | null;

    if (!iconLink) {
      iconLink = document.createElement("link");
      iconLink.rel = "icon";
      document.head.appendChild(iconLink);
    }

    iconLink.href = iconHref;
  }, [platformSettings.logoUrl, platformSettings.platformName]);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-[var(--border)] bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center text-slate-700 md:hidden"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-label={isMobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <Link to="/" className="flex min-w-0 items-center gap-2">
            <img src={platformSettings.logoUrl || "/images/logoo2.png"} alt="TransLink logo" className="h-10 w-auto sm:h-10 lg:h-12" />
            <span className="truncate text-base font-extrabold text-[var(--primary)] sm:text-lg lg:text-xl">{platformSettings.platformName}</span>
          </Link>
          <nav className="hidden gap-6 md:flex">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  isActive ? "text-sm text-[var(--primary)]" : "text-sm text-slate-700"
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto hidden items-center gap-1.5 md:flex">
            <Link to="/auth/login">
              <Button variant="outline" className="px-3 py-1.5 sm:px-3.5">
                {language === "rw" ? "Injira" : language === "fr" ? "Connexion" : "Login"}
              </Button>
            </Link>
            <Link to="/auth/register">
              <Button className="px-3 py-1.5 sm:px-3.5">
                {language === "rw" ? "Iyandikishe" : language === "fr" ? "Inscription" : "Register"}
              </Button>
            </Link>
          </div>
        </div>
        {isMobileMenuOpen && (
          <div className="border-t border-[var(--border)] bg-white px-3 py-3 md:hidden">
            <nav className="flex flex-col gap-2">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    isActive
                      ? "rounded-xl bg-[#e8f6ee] px-3 py-2 text-sm font-medium text-[var(--primary)]"
                      : "rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link to="/auth/login">
                <Button variant="outline" className="w-full px-3 py-2">
                  {language === "rw" ? "Injira" : language === "fr" ? "Connexion" : "Login"}
                </Button>
              </Link>
              <Link to="/auth/register">
                <Button className="w-full px-3 py-2">
                  {language === "rw" ? "Iyandikishe" : language === "fr" ? "Inscription" : "Register"}
                </Button>
              </Link>
            </div>
          </div>
        )}
      </header>
      <main className={isHomePage ? "w-full flex-1" : "mx-auto w-full max-w-7xl flex-1 px-4 py-6"}>
        <Outlet />
      </main>
      <PublicFooter
        platformName={platformSettings.platformName}
        logoUrl={platformSettings.logoUrl}
        supportEmail={platformSettings.supportEmail}
        supportPhone={platformSettings.supportPhone}
        supportWhatsapp={platformSettings.supportWhatsapp}
        contactAddress={platformSettings.contactAddress}
        defaultCity={platformSettings.defaultCity}
        defaultCountry={platformSettings.defaultCountry}
        appStoreUrl={platformSettings.appStoreUrl}
        playStoreUrl={platformSettings.playStoreUrl}
        aboutPageUrl={platformSettings.aboutPageUrl}
        blogUrl={platformSettings.blogUrl}
        faqUrl={platformSettings.faqUrl}
        supportPageUrl={platformSettings.supportPageUrl}
      />
    </div>
  );
};

