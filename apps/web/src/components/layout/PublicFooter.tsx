import { Link } from "react-router-dom";
import { Mail, MapPin, Phone } from "lucide-react";

export const PublicFooter = () => (
  <footer className="border-t border-[var(--border)] bg-[#f8fbf9]">
    <div className="mx-auto grid w-full max-w-7xl grid-cols-2 gap-3 px-3 py-3 text-sm text-slate-600 md:grid-cols-[0.9fr_0.7fr_0.85fr_1fr] md:items-start md:px-4 md:py-3.5">
      <div>
        <img src="/images/logoo2.png" alt="TransLink logo" className="h-9 w-auto" />
        <h3 className="mt-2 text-sm font-extrabold leading-none text-slate-900">About Us</h3>
        <div className="mt-1.5 space-y-0.5 text-[11px] leading-4 sm:text-xs sm:leading-5">
          <Link to="/about" className="block hover:text-[var(--primary)]">About Us</Link>
          <Link to="/blog" className="block hover:text-[var(--primary)]">Blog</Link>
        </div>
      </div>

      <div>
        <h3 className="text-xs font-extrabold leading-none text-slate-900 sm:text-sm">Help</h3>
        <div className="mt-1.5 space-y-0.5 text-[11px] sm:text-xs">
          <Link to="/help" className="block hover:text-[var(--primary)]">FAQ</Link>
          <Link to="/routes" className="block hover:text-[var(--primary)]">Routes</Link>
          <Link to="/help" className="block hover:text-[var(--primary)]">Support</Link>
        </div>
      </div>

      <div>
        <h3 className="text-xs font-extrabold leading-none text-slate-900 sm:text-sm">Download Our App</h3>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          <a href="#" className="block">
            <img src="/images/appstore.png" alt="Download on the App Store" className="h-8 w-auto rounded-md sm:h-9" />
          </a>
          <a href="#" className="block">
            <img src="/images/playstore.png" alt="Get it on Google Play" className="h-8 w-auto rounded-md sm:h-9" />
          </a>
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex items-start gap-1.5 text-[11px] leading-4 sm:text-xs sm:leading-5">
          <Mail size={14} className="mt-0.5 text-[var(--primary)]" />
          <span>info@translink.rw</span>
        </div>
        <div className="flex items-start gap-1.5 text-[11px] leading-4 sm:text-xs sm:leading-5">
          <MapPin size={14} className="mt-0.5 text-[var(--primary)]" />
          <span>Kigali, Rwanda</span>
        </div>
        <div className="flex items-start gap-1.5 text-[11px] leading-4 sm:text-xs sm:leading-5">
          <Phone size={14} className="mt-0.5 text-[var(--primary)]" />
          <span>+250 788 123 456</span>
        </div>
        <div className="flex items-start gap-1.5 text-[11px] leading-4 sm:text-xs sm:leading-5">
          <MapPin size={14} className="mt-0.5 text-[var(--primary)]" />
          <span>Kigali, Rwanda</span>
        </div>
      </div>
    </div>
    <div className="border-t border-[var(--border)]">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-1.5 px-3 py-2 text-[10px] text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-4">
        <p>&copy; {new Date().getFullYear()} TransLink Rwanda. All rights reserved.</p>
        <Link to="/terms" className="hover:text-[var(--primary)]">Terms of Service</Link>
      </div>
    </div>
  </footer>
);
