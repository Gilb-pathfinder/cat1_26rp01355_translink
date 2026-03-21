import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";

type AdminSettingsForm = {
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
  paymentGateway: string;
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
  qrValidation: boolean;
  agencyAutoApproval: boolean;
  bookingWindowDays: number;
  maxTicketsPerBooking: number;
};

const defaultForm: AdminSettingsForm = {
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
  paymentGateway: "MoMo + Card",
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
  assistantPlaceholder: "Ask about routes, seats, or payment",
  qrValidation: true,
  agencyAutoApproval: false,
  bookingWindowDays: 30,
  maxTicketsPerBooking: 5
};

const inputClassName = "rounded-md border border-[#d7e3db] bg-white px-3 py-2 text-sm";
const sectionClassName = "space-y-4";

export default function AdminSettingsPage() {
  const [form, setForm] = useState<AdminSettingsForm>(defaultForm);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const loadSettings = async () => {
      setIsLoading(true);
      setError("");
      try {
        const response = await api.get<AdminSettingsForm>("/admin/settings");
        setForm({ ...defaultForm, ...response.data });
      } catch (err: any) {
        setError(err?.response?.data?.message || "Failed to load admin settings.");
      } finally {
        setIsLoading(false);
      }
    };

    void loadSettings();
  }, []);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");
    setSuccess("");
    try {
      const response = await api.put<AdminSettingsForm>("/admin/settings", form);
      setForm({ ...defaultForm, ...response.data });
      setSuccess("Admin settings updated.");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to save admin settings.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-3xl font-extrabold text-slate-900">System Settings</h2>
        <p className="text-sm text-[var(--muted)]">Manage platform identity, support defaults, and operational rules.</p>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {success && <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">{success}</p>}

      <form className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]" onSubmit={handleSave}>
        <Card className={sectionClassName}>
          <div>
            <h3 className="text-lg font-bold">Platform Collection</h3>
            <p className="text-sm text-[var(--muted)]">Branding and public-facing defaults.</p>
          </div>
          {isLoading ? (
            <p className="text-sm text-[var(--muted)]">Loading settings...</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <input className={inputClassName} value={form.platformName} onChange={(e) => setForm((prev) => ({ ...prev, platformName: e.target.value }))} placeholder="Platform Name" />
              <input className={inputClassName} value={form.logoUrl} onChange={(e) => setForm((prev) => ({ ...prev, logoUrl: e.target.value }))} placeholder="Logo URL" />
              <input className={inputClassName} value={form.heroEyebrow} onChange={(e) => setForm((prev) => ({ ...prev, heroEyebrow: e.target.value }))} placeholder="Hero Eyebrow" />
              <input className={inputClassName} value={form.heroTitle} onChange={(e) => setForm((prev) => ({ ...prev, heroTitle: e.target.value }))} placeholder="Hero Title" />
              <input className={`${inputClassName} sm:col-span-2`} value={form.heroSubtitle} onChange={(e) => setForm((prev) => ({ ...prev, heroSubtitle: e.target.value }))} placeholder="Hero Subtitle" />
              <input className={`${inputClassName} sm:col-span-2`} value={form.heroBackgroundImageUrl} onChange={(e) => setForm((prev) => ({ ...prev, heroBackgroundImageUrl: e.target.value }))} placeholder="Landing Background Image URL" />
              <input className={inputClassName} value={form.defaultCurrency} onChange={(e) => setForm((prev) => ({ ...prev, defaultCurrency: e.target.value }))} placeholder="Currency" />
              <input className={inputClassName} value={form.defaultCountry} onChange={(e) => setForm((prev) => ({ ...prev, defaultCountry: e.target.value }))} placeholder="Default Country" />
              <input className={inputClassName} value={form.defaultCity} onChange={(e) => setForm((prev) => ({ ...prev, defaultCity: e.target.value }))} placeholder="Default City" />
              <input className={`${inputClassName} sm:col-span-2`} value={form.paymentGateway} onChange={(e) => setForm((prev) => ({ ...prev, paymentGateway: e.target.value }))} placeholder="Payment Gateway" />
            </div>
          )}
        </Card>

        <Card className={sectionClassName}>
          <div>
            <h3 className="text-lg font-bold">Support Collection</h3>
            <p className="text-sm text-[var(--muted)]">Main support contact channels used across the system.</p>
          </div>
          {isLoading ? (
            <p className="text-sm text-[var(--muted)]">Loading settings...</p>
          ) : (
            <div className="grid gap-3">
              <input className={inputClassName} type="email" value={form.supportEmail} onChange={(e) => setForm((prev) => ({ ...prev, supportEmail: e.target.value }))} placeholder="Support Email" />
              <input className={inputClassName} value={form.supportPhone} onChange={(e) => setForm((prev) => ({ ...prev, supportPhone: e.target.value }))} placeholder="Support Phone" />
              <input className={inputClassName} value={form.supportWhatsapp} onChange={(e) => setForm((prev) => ({ ...prev, supportWhatsapp: e.target.value }))} placeholder="Support WhatsApp" />
              <input className={inputClassName} value={form.contactAddress} onChange={(e) => setForm((prev) => ({ ...prev, contactAddress: e.target.value }))} placeholder="Contact Address" />
            </div>
          )}
        </Card>

        <Card className={sectionClassName}>
          <div>
            <h3 className="text-lg font-bold">Public Experience Collection</h3>
            <p className="text-sm text-[var(--muted)]">Landing, assistant, app-store, and footer links.</p>
          </div>
          {isLoading ? (
            <p className="text-sm text-[var(--muted)]">Loading settings...</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <input className={inputClassName} value={form.appStoreUrl} onChange={(e) => setForm((prev) => ({ ...prev, appStoreUrl: e.target.value }))} placeholder="App Store URL" />
              <input className={inputClassName} value={form.playStoreUrl} onChange={(e) => setForm((prev) => ({ ...prev, playStoreUrl: e.target.value }))} placeholder="Play Store URL" />
              <input className={inputClassName} value={form.aboutPageUrl} onChange={(e) => setForm((prev) => ({ ...prev, aboutPageUrl: e.target.value }))} placeholder="About Link" />
              <input className={inputClassName} value={form.blogUrl} onChange={(e) => setForm((prev) => ({ ...prev, blogUrl: e.target.value }))} placeholder="Blog Link" />
              <input className={inputClassName} value={form.faqUrl} onChange={(e) => setForm((prev) => ({ ...prev, faqUrl: e.target.value }))} placeholder="FAQ Link" />
              <input className={inputClassName} value={form.supportPageUrl} onChange={(e) => setForm((prev) => ({ ...prev, supportPageUrl: e.target.value }))} placeholder="Support Link" />
              <input className={inputClassName} value={form.assistantBadge} onChange={(e) => setForm((prev) => ({ ...prev, assistantBadge: e.target.value }))} placeholder="Assistant Badge" />
              <input className={inputClassName} value={form.assistantTitle} onChange={(e) => setForm((prev) => ({ ...prev, assistantTitle: e.target.value }))} placeholder="Assistant Title" />
              <input className={inputClassName} value={form.assistantPanelTitle} onChange={(e) => setForm((prev) => ({ ...prev, assistantPanelTitle: e.target.value }))} placeholder="Assistant Panel Title" />
              <input className={`${inputClassName} sm:col-span-2`} value={form.assistantPlaceholder} onChange={(e) => setForm((prev) => ({ ...prev, assistantPlaceholder: e.target.value }))} placeholder="Assistant Input Placeholder" />
            </div>
          )}
        </Card>

        <Card className={`${sectionClassName} xl:col-span-2`}>
          <div>
            <h3 className="text-lg font-bold">Operations Collection</h3>
            <p className="text-sm text-[var(--muted)]">Booking limits and platform control toggles.</p>
          </div>
          {isLoading ? (
            <p className="text-sm text-[var(--muted)]">Loading settings...</p>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <input className={inputClassName} type="number" min={1} max={365} value={form.bookingWindowDays} onChange={(e) => setForm((prev) => ({ ...prev, bookingWindowDays: Number(e.target.value) || 1 }))} placeholder="Booking Window (Days)" />
                <input className={inputClassName} type="number" min={1} max={20} value={form.maxTicketsPerBooking} onChange={(e) => setForm((prev) => ({ ...prev, maxTicketsPerBooking: Number(e.target.value) || 1 }))} placeholder="Max Tickets Per Booking" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex items-center gap-2 rounded-md border border-[#d7e3db] bg-[#f8fbf9] px-3 py-2 text-sm text-slate-700">
                  <input type="checkbox" checked={form.qrValidation} onChange={(e) => setForm((prev) => ({ ...prev, qrValidation: e.target.checked }))} />
                  Enable QR validation
                </label>
                <label className="flex items-center gap-2 rounded-md border border-[#d7e3db] bg-[#f8fbf9] px-3 py-2 text-sm text-slate-700">
                  <input type="checkbox" checked={form.agencyAutoApproval} onChange={(e) => setForm((prev) => ({ ...prev, agencyAutoApproval: e.target.checked }))} />
                  Enable agency auto-approval
                </label>
              </div>
            </>
          )}
          <div className="flex justify-end">
            <Button type="submit" disabled={isLoading || isSubmitting}>{isSubmitting ? "Saving..." : "Save Settings"}</Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
