import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Bot, BrainCircuit, CheckCircle2, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { api } from "@/services/api";

const today = new Date().toISOString().split("T")[0];

type AgencyCard = {
  id: string;
  name: string;
  slogan: string;
  city: string;
  phone: string;
  website: string;
  logo: string;
  galleryImages: string[];
};

type LandingRoute = {
  from: string;
  to: string;
  time: string;
  price: string;
  tripCount: number;
};

type LandingStats = {
  approvedAgencyCount: number;
  routeCount: number;
  paidPassengerCount: number;
};

type LandingData = {
  stats: LandingStats;
  popularRoutes: LandingRoute[];
  defaultSearch: { origin: string; destination: string } | null;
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

type AssistantMessage = {
  id: string;
  role: "assistant" | "user";
  text: string;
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

const normalizeLandingRoute = (value: unknown): LandingRoute | null => {
  if (!value || typeof value !== "object") return null;
  const route = value as Partial<LandingRoute>;
  return {
    from: typeof route.from === "string" ? route.from : "",
    to: typeof route.to === "string" ? route.to : "",
    time: typeof route.time === "string" ? route.time : "",
    price: typeof route.price === "string" ? route.price : "",
    tripCount: typeof route.tripCount === "number" ? route.tripCount : 0
  };
};

const normalizeLandingData = (value: unknown): LandingData | null => {
  if (!value || typeof value !== "object") return null;
  const payload = value as Partial<LandingData>;
  const stats =
    payload.stats && typeof payload.stats === "object"
      ? payload.stats
      : { approvedAgencyCount: 0, routeCount: 0, paidPassengerCount: 0 };
  const popularRoutes = Array.isArray(payload.popularRoutes)
    ? payload.popularRoutes.map(normalizeLandingRoute).filter((route): route is LandingRoute => route !== null)
    : [];
  const defaultSearch =
    payload.defaultSearch &&
    typeof payload.defaultSearch === "object" &&
    typeof payload.defaultSearch.origin === "string" &&
    typeof payload.defaultSearch.destination === "string"
      ? {
          origin: payload.defaultSearch.origin,
          destination: payload.defaultSearch.destination
        }
      : null;

  return {
    stats: {
      approvedAgencyCount:
        typeof stats.approvedAgencyCount === "number" ? stats.approvedAgencyCount : 0,
      routeCount: typeof stats.routeCount === "number" ? stats.routeCount : 0,
      paidPassengerCount:
        typeof stats.paidPassengerCount === "number" ? stats.paidPassengerCount : 0
    },
    popularRoutes,
    defaultSearch
  };
};

const normalizeAgencyCard = (value: unknown): AgencyCard | null => {
  if (!value || typeof value !== "object") return null;
  const agency = value as Partial<AgencyCard> & { galleryImages?: unknown };
  const galleryImages = Array.isArray(agency.galleryImages)
    ? agency.galleryImages.filter((image): image is string => typeof image === "string" && image.length > 0)
    : [];

  return {
    id: typeof agency.id === "string" ? agency.id : "",
    name: typeof agency.name === "string" ? agency.name : "",
    slogan: typeof agency.slogan === "string" ? agency.slogan : "",
    city: typeof agency.city === "string" ? agency.city : "",
    phone: typeof agency.phone === "string" ? agency.phone : "",
    website: typeof agency.website === "string" ? agency.website : "",
    logo: typeof agency.logo === "string" ? agency.logo : "",
    galleryImages
  };
};

const normalizeAgencyCards = (value: unknown): AgencyCard[] => {
  if (!Array.isArray(value)) return [];
  return value
    .map(normalizeAgencyCard)
    .filter((agency): agency is AgencyCard => agency !== null && agency.id.length > 0);
};

export default function LandingPage() {
  const navigate = useNavigate();
  const [landingData, setLandingData] = useState<LandingData | null>(null);
  const travelDate = today;
  const passengers = 1;
  const [agencies, setAgencies] = useState<AgencyCard[]>([]);
  const [platformSettings, setPlatformSettings] = useState<PublicPlatformSettings>(defaultPlatformSettings);
  const [slideIndex, setSlideIndex] = useState(0);
  const [isLoadingLanding, setIsLoadingLanding] = useState(true);
  const [isLoadingAgencies, setIsLoadingAgencies] = useState(true);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [assistantInput, setAssistantInput] = useState("");
  const [assistantMessages, setAssistantMessages] = useState<AssistantMessage[]>([
    {
      id: "assistant-welcome",
      role: "assistant",
      text: "Hi. I can help you find a route, compare agencies, or start a booking."
    }
  ]);

  const popularRoutes = landingData?.popularRoutes ?? [];
  const origin = landingData?.defaultSearch?.origin || popularRoutes[0]?.from || "";
  const destination = landingData?.defaultSearch?.destination || popularRoutes[0]?.to || "";

  const handleSearch = () => {
    if (!origin || !destination) {
      navigate("/routes");
      return;
    }

    const params = new URLSearchParams();
    if (origin) params.set("origin", origin);
    if (destination) params.set("destination", destination);
    if (travelDate) params.set("date", travelDate);
    if (passengers > 0) params.set("passengers", String(passengers));
    navigate(`/routes?${params.toString()}`);
  };

  const handleRouteSearch = (from: string, to: string) => {
    const params = new URLSearchParams();
    params.set("origin", from);
    params.set("destination", to);
    params.set("date", travelDate || today);
    navigate(`/routes?${params.toString()}`);
  };

  const handleAssistantSuggestion = (action: "find-route" | "compare-agencies" | "help-booking") => {
    if (action === "find-route") {
      setAssistantMessages((prev) => [
        ...prev,
        { id: `user-${Date.now()}`, role: "user", text: "Help me find a route." },
        {
          id: `assistant-${Date.now()}-route`,
          role: "assistant",
          text: origin && destination
            ? `I can open routes from ${origin} to ${destination} for today.`
            : "I can open the route search page so you can choose origin, destination, and departure."
        }
      ]);
      handleSearch();
      return;
    }

    if (action === "compare-agencies") {
      setAssistantMessages((prev) => [
        ...prev,
        { id: `user-${Date.now()}`, role: "user", text: "Compare agencies." },
        {
          id: `assistant-${Date.now()}-agency`,
          role: "assistant",
          text: agencies.length > 0
            ? `You currently have ${agencies.length} approved agencies to explore below in Trusted Partners.`
            : "Agency results are still loading. You can still open routes and compare operators there."
        }
      ]);
      return;
    }

    setAssistantMessages((prev) => [
      ...prev,
      { id: `user-${Date.now()}`, role: "user", text: "Guide me through booking." },
      {
        id: `assistant-${Date.now()}-booking`,
        role: "assistant",
        text: "Booking flow is: choose a route, pick a seat, enter passenger details, then pay to receive your ticket confirmation."
      }
    ]);
  };

  const handleAssistantSend = () => {
    const trimmed = assistantInput.trim();
    if (!trimmed) return;

    let response = "I can help with routes, agencies, seats, and booking steps. Try asking for route search or booking help.";
    const normalized = trimmed.toLowerCase();

    if (normalized.includes("route") || normalized.includes("trip") || normalized.includes("bus")) {
      response = "Use route search to choose agency, origin, destination, date, and departure. I can open that page for you now.";
    } else if (normalized.includes("agency") || normalized.includes("company")) {
      response = "You can compare agencies from the route search filters and from the Trusted Partners section below.";
    } else if (normalized.includes("seat") || normalized.includes("book") || normalized.includes("payment")) {
      response = "After selecting a bus, you choose a seat, enter passenger information, and then complete payment to get your ticket.";
    }

    setAssistantMessages((prev) => [
      ...prev,
      { id: `user-${Date.now()}`, role: "user", text: trimmed },
      { id: `assistant-${Date.now()}`, role: "assistant", text: response }
    ]);
    setAssistantInput("");
  };

  useEffect(() => {
    const sliderTimer = window.setInterval(() => {
      setSlideIndex((prev) => prev + 1);
    }, 2400);

    return () => {
      window.clearInterval(sliderTimer);
    };
  }, []);

  useEffect(() => {
    const loadLanding = async () => {
      setIsLoadingLanding(true);
      try {
        const response = await api.get<LandingData>("/public/landing");
        setLandingData(normalizeLandingData(response.data));
      } catch {
        setLandingData(null);
      } finally {
        setIsLoadingLanding(false);
      }
    };

    const loadAgencies = async () => {
      setIsLoadingAgencies(true);
      try {
        const response = await api.get<AgencyCard[]>("/public/agencies");
        setAgencies(normalizeAgencyCards(response.data));
      } catch {
        setAgencies([]);
      } finally {
        setIsLoadingAgencies(false);
      }
    };

    const loadPlatformSettings = async () => {
      try {
        const response = await api.get<PublicPlatformSettings>("/public/platform-settings");
        setPlatformSettings({ ...defaultPlatformSettings, ...response.data });
      } catch {
        setPlatformSettings(defaultPlatformSettings);
      }
    };

    void loadLanding();
    void loadAgencies();
    void loadPlatformSettings();
  }, []);

  return (
    <div className="space-y-0 pb-0">
      <section className="relative overflow-x-clip overflow-y-visible border border-[#d4dfd7] min-[380px]:min-h-[360px] lg:min-h-[320px]">
        <div
          className="tl-hero-motion absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(90deg, rgba(246,251,248,0.82) 0%, rgba(246,251,248,0.68) 34%, rgba(246,251,248,0.28) 62%, rgba(15,23,42,0.08) 100%), url('${platformSettings.heroBackgroundImageUrl || "/images/bdbg.png"}')`
          }}
        />
        <div className="relative z-10 px-3 py-3.5 sm:px-4 sm:py-4 md:px-4 md:py-3.5">
          <div className="flex min-h-[280px] flex-col justify-between gap-3 sm:min-h-[310px] md:min-h-[320px] md:flex-row md:items-start">
            <div className="max-w-xl pr-0 md:pr-24">
              <p className="text-xs font-semibold leading-tight text-[var(--primary)] sm:text-sm">{platformSettings.heroEyebrow}</p>
              <h1 className="mt-1.5 max-w-[12ch] text-3xl font-extrabold leading-[0.95] text-slate-900 sm:max-w-none sm:text-4xl lg:text-4xl xl:text-5xl">{platformSettings.heroTitle}</h1>
              <div className="mt-2 inline-block max-w-lg rounded-2xl bg-white/72 px-3 py-2 shadow-[0_10px_30px_rgba(15,23,42,0.08)] backdrop-blur-[2px] sm:px-4">
                <p className="text-base leading-6 text-slate-800 lg:text-base xl:text-lg">{platformSettings.heroSubtitle}</p>
                <ul className="mt-3 space-y-1.5 text-sm text-slate-800 lg:text-sm xl:text-base">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-[var(--primary)]" />
                    Real-time seat availability
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-[var(--primary)]" />
                    Secure payment (MoMo / Cards)
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-[var(--primary)]" />
                    Track your trip live
                  </li>
                </ul>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link to="/book">
                  <Button className="rounded-lg px-4 py-2.5 text-sm">Book Ticket</Button>
                </Link>
                <Link to="/auth/login" className="sm:hidden">
                  <Button variant="outline" className="rounded-lg border-[#cedad2] bg-white/90 px-4 py-2.5 text-sm">Get Started</Button>
                </Link>
                <Link to="/how-it-works">
                  <Button variant="outline" className="rounded-lg border-[#cedad2] bg-white/90 px-4 py-2.5 text-sm">How It Works</Button>
                </Link>
              </div>
            </div>
            <Link to="/book" className="hidden self-start md:absolute md:bottom-6 md:right-6 md:block">
              <Button className="rounded-lg border border-[#ffffff] px-4 py-2 text-sm">Buy Ticket</Button>
            </Link>
          </div>
          <div className="absolute right-3 top-3 z-30 sm:right-4 sm:top-4 md:right-6 md:top-5">
            <button
              type="button"
              onClick={() => setIsAssistantOpen((prev) => !prev)}
              className="inline-flex min-w-[176px] items-center justify-between gap-2 rounded-2xl border border-white/70 bg-white/80 px-3 py-1.5 text-left shadow-[0_14px_40px_rgba(15,23,42,0.14)] backdrop-blur-sm sm:min-w-0 sm:justify-start sm:gap-1.5 sm:px-2"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--primary)] text-white shadow-sm">
                <Bot size={16} />
              </div>
              <div className="flex items-center gap-1">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#ebfff4] text-[var(--primary)]">
                  <Sparkles size={14} />
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#eef5ff] text-[#2563eb]">
                  <BrainCircuit size={14} />
                </span>
              </div>
              <div className="hidden max-w-[160px] sm:block">
                <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-500">{platformSettings.assistantBadge}</p>
                <p className="text-xs font-semibold leading-tight text-slate-900">{platformSettings.assistantTitle}</p>
              </div>
            </button>
            {isAssistantOpen && (
              <div className="absolute right-0 top-[calc(100%+0.5rem)] z-40 w-[min(22rem,calc(100vw-1.5rem))] rounded-3xl border border-[#d4dfd7] bg-white/95 p-3 shadow-[0_24px_60px_rgba(15,23,42,0.18)] backdrop-blur sm:w-[22rem]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Booking Assistant</p>
                    <h3 className="text-base font-bold text-slate-900">{platformSettings.assistantPanelTitle}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsAssistantOpen(false)}
                    className="rounded-full p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    aria-label="Close assistant"
                  >
                    <X size={16} />
                  </button>
                </div>
                <div className="mt-3 space-y-2 rounded-2xl bg-[#f7faf8] p-2">
                  {assistantMessages.slice(-4).map((message) => (
                    <div
                      key={message.id}
                      className={`max-w-[92%] rounded-2xl px-3 py-2 text-sm leading-5 ${
                        message.role === "assistant"
                          ? "bg-white text-slate-700"
                          : "ml-auto bg-[var(--primary)] text-white"
                      }`}
                    >
                      {message.text}
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleAssistantSuggestion("find-route")}
                    className="rounded-full border border-[#cfe2d7] bg-[#f4faf6] px-3 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    Find route
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAssistantSuggestion("compare-agencies")}
                    className="rounded-full border border-[#cfe2d7] bg-[#f4faf6] px-3 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    Compare agencies
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAssistantSuggestion("help-booking")}
                    className="rounded-full border border-[#cfe2d7] bg-[#f4faf6] px-3 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    How booking works
                  </button>
                </div>
                <div className="mt-3 flex gap-2">
                  <input
                    value={assistantInput}
                    onChange={(e) => setAssistantInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAssistantSend();
                      }
                    }}
                    placeholder={platformSettings.assistantPlaceholder}
                    className="min-w-0 flex-1 rounded-2xl border border-[#d4dfd7] bg-white px-3 py-2 text-sm outline-none"
                  />
                  <Button className="shrink-0 px-3" onClick={handleAssistantSend}>
                    Send
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-3 lg:grid-cols-[1.2fr_0.95fr]">
        <Card className="!rounded-none border-[#d4dfd7] bg-white/95 p-3.5 sm:p-4">
          <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Popular Routes</h2>
          {isLoadingLanding ? (
            <p className="mt-3 text-sm text-[var(--muted)]">Loading routes...</p>
          ) : popularRoutes.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--muted)]">No routes available yet.</p>
          ) : (
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {popularRoutes.map((route) => (
                <article key={`${route.from}-${route.to}`} className="rounded-lg border border-[#d4dfd7] bg-[#fbfdfc] p-2.5">
                  <p className="font-bold text-slate-900">
                    {route.from} to {route.to}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-700">{route.price}</p>
                  <Button className="mt-2 h-8 rounded-md px-3 text-xs" onClick={() => handleRouteSearch(route.from, route.to)}>
                    View Buses
                  </Button>
                </article>
              ))}
            </div>
          )}
        </Card>

        <Card className="!rounded-none border-[#d4dfd7] bg-white/95 p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">Our Trusted Partners</h2>
          </div>
          {isLoadingAgencies ? (
            <p className="mt-4 text-sm text-[var(--muted)]">Loading agencies...</p>
          ) : agencies.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--muted)]">No approved agencies available yet.</p>
          ) : (
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
              {agencies.map((agency) => (
                <article key={agency.id} className="rounded-lg border border-[#d4dfd7] bg-[#fbfdfc] p-3">
                  <div className="flex items-start gap-3">
                    {agency.galleryImages?.length ? (
                      <div className="relative h-10 w-10 overflow-hidden rounded-md border border-[#d7e3db]">
                        <div
                          className="flex h-full w-full transition-transform duration-700 ease-in-out"
                          style={{ transform: `translateX(-${(slideIndex % agency.galleryImages.length) * 100}%)` }}
                        >
                          {agency.galleryImages.map((image, index) => (
                            <img
                              key={`${agency.id}-gallery-${index}`}
                              src={image}
                              alt={`${agency.name} ${index + 1}`}
                              className="h-full w-full shrink-0 object-cover"
                            />
                          ))}
                        </div>
                      </div>
                    ) : agency.logo ? (
                      <img src={agency.logo} alt={agency.name} className="h-10 w-10 rounded-md border border-[#d7e3db] object-cover" />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-md border border-[#d7e3db] bg-[#f4faf6] text-xs font-bold text-[var(--primary)]">
                        {agency.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-base font-bold text-slate-900 sm:text-lg">{agency.name}</p>
                      <p className="text-sm text-[var(--muted)]">{agency.city || "Kigali"}</p>
                    </div>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-[var(--muted)] sm:text-sm">{agency.slogan || "Trusted transport company."}</p>
                  <Button className="mt-2 h-9 rounded-md px-4 text-sm" onClick={handleSearch}>
                    View Buses
                  </Button>
                </article>
              ))}
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}
