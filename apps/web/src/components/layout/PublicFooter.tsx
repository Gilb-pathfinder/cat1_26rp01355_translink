import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";

type PublicFooterProps = {
  platformName: string;
  logoUrl: string;
  supportEmail: string;
  supportPhone: string;
  supportWhatsapp: string;
  contactAddress: string;
  defaultCity: string;
  defaultCountry: string;
  appStoreUrl: string;
  playStoreUrl: string;
  aboutPageUrl: string;
  blogUrl: string;
  faqUrl: string;
  supportPageUrl: string;
};

const FooterNavLink = ({ to, children }: { to: string; children: ReactNode }) =>
  to.startsWith("http") ? (
    <a href={to} target="_blank" rel="noreferrer" className="block hover:text-[var(--primary)]">
      {children}
    </a>
  ) : (
    <Link to={to} className="block hover:text-[var(--primary)]">
      {children}
    </Link>
  );

export const PublicFooter = ({
  platformName,
  logoUrl,
  supportEmail,
  supportPhone,
  supportWhatsapp,
  contactAddress,
  defaultCity,
  defaultCountry,
  appStoreUrl,
  playStoreUrl,
  aboutPageUrl,
  blogUrl,
  faqUrl,
  supportPageUrl
}: PublicFooterProps) => (
  <footer className="border-t border-[var(--border)] bg-[#f8fbf9]">
    <div className="mx-auto grid w-full max-w-7xl grid-cols-2 gap-3 px-3 py-3 text-sm text-slate-600 md:grid-cols-[0.9fr_0.7fr_0.85fr_1fr] md:items-start md:px-4 md:py-3.5">
      <div>
        <img src={logoUrl || "/images/logoo2.png"} alt="TransLink logo" className="h-9 w-auto" />
        <h3 className="mt-2 text-sm font-extrabold leading-none text-slate-900">About Us</h3>
        <div className="mt-1.5 space-y-0.5 text-[11px] leading-4 sm:text-xs sm:leading-5">
          <FooterNavLink to={aboutPageUrl}>About Us</FooterNavLink>
          <FooterNavLink to={blogUrl}>Blog</FooterNavLink>
        </div>
      </div>

      <div>
        <h3 className="text-xs font-extrabold leading-none text-slate-900 sm:text-sm">Help</h3>
        <div className="mt-1.5 space-y-0.5 text-[11px] sm:text-xs">
          <FooterNavLink to={faqUrl}>FAQ</FooterNavLink>
          <Link to="/routes" className="block hover:text-[var(--primary)]">Routes</Link>
          <FooterNavLink to={supportPageUrl}>Support</FooterNavLink>
        </div>
      </div>

      <div>
        <h3 className="text-xs font-extrabold leading-none text-slate-900 sm:text-sm">Download Our App</h3>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          <a href={appStoreUrl || "#"} target={appStoreUrl ? "_blank" : undefined} rel={appStoreUrl ? "noreferrer" : undefined} className="block">
            <img src="/images/appstore.png" alt="Download on the App Store" className="h-8 w-auto rounded-md sm:h-9" />
          </a>
          <a href={playStoreUrl || "#"} target={playStoreUrl ? "_blank" : undefined} rel={playStoreUrl ? "noreferrer" : undefined} className="block">
            <img src="/images/playstore.png" alt="Get it on Google Play" className="h-8 w-auto rounded-md sm:h-9" />
          </a>
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex items-start gap-1.5 text-[11px] leading-4 sm:text-xs sm:leading-5">
          <Mail size={14} className="mt-0.5 text-[var(--primary)]" />
          <span>{supportEmail}</span>
        </div>
        <div className="flex items-start gap-1.5 text-[11px] leading-4 sm:text-xs sm:leading-5">
          <MapPin size={14} className="mt-0.5 text-[var(--primary)]" />
          <span>{contactAddress || `${defaultCity}, ${defaultCountry}`}</span>
        </div>
        <div className="flex items-start gap-1.5 text-[11px] leading-4 sm:text-xs sm:leading-5">
          <Phone size={14} className="mt-0.5 text-[var(--primary)]" />
          <span>{supportPhone}</span>
        </div>
        <div className="flex items-start gap-1.5 text-[11px] leading-4 sm:text-xs sm:leading-5">
          <MessageCircle size={14} className="mt-0.5 text-[var(--primary)]" />
          <span>{supportWhatsapp}</span>
        </div>
      </div>
    </div>
    <div className="border-t border-[var(--border)]">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-1.5 px-3 py-2 text-[10px] text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-4">
        <p>&copy; {new Date().getFullYear()} {platformName}. All rights reserved.</p>
        <Link to="/terms" className="hover:text-[var(--primary)]">Terms of Service</Link>
      </div>
    </div>
  </footer>
);
