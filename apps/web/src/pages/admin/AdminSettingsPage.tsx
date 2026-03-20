import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export default function AdminSettingsPage() {
  const [form, setForm] = useState({
    platformName: "TransLink Rwanda",
    supportEmail: "support@translink.rw",
    supportPhone: "+250 788 123 456",
    defaultCurrency: "RWF",
    paymentGateway: "MoMo + Card",
    qrValidation: true,
    agencyAutoApproval: false
  });
  const [saved, setSaved] = useState("");

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-3xl font-extrabold text-slate-900">System Settings</h2>
        <p className="text-sm text-[var(--muted)]">Manage core platform defaults and operational toggles.</p>
      </div>

      {saved && <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{saved}</p>}

      <Card>
        <h3 className="text-lg font-bold">Settings Form</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <input className="rounded-md border border-[#d7e3db] bg-white px-3 py-2 text-sm" value={form.platformName} onChange={(e) => setForm((p) => ({ ...p, platformName: e.target.value }))} placeholder="Platform Name" />
          <input className="rounded-md border border-[#d7e3db] bg-white px-3 py-2 text-sm" value={form.supportEmail} onChange={(e) => setForm((p) => ({ ...p, supportEmail: e.target.value }))} placeholder="Support Email" />
          <input className="rounded-md border border-[#d7e3db] bg-white px-3 py-2 text-sm" value={form.supportPhone} onChange={(e) => setForm((p) => ({ ...p, supportPhone: e.target.value }))} placeholder="Support Phone" />
          <input className="rounded-md border border-[#d7e3db] bg-white px-3 py-2 text-sm" value={form.defaultCurrency} onChange={(e) => setForm((p) => ({ ...p, defaultCurrency: e.target.value }))} placeholder="Currency" />
          <input className="rounded-md border border-[#d7e3db] bg-white px-3 py-2 text-sm sm:col-span-2" value={form.paymentGateway} onChange={(e) => setForm((p) => ({ ...p, paymentGateway: e.target.value }))} placeholder="Payment Gateway" />
          <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={form.qrValidation} onChange={(e) => setForm((p) => ({ ...p, qrValidation: e.target.checked }))} /> Enable QR validation</label>
          <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={form.agencyAutoApproval} onChange={(e) => setForm((p) => ({ ...p, agencyAutoApproval: e.target.checked }))} /> Enable agency auto-approval</label>
        </div>
        <div className="mt-4 flex justify-end">
          <Button type="button" onClick={() => setSaved("Settings saved locally.")}>Save Settings</Button>
        </div>
      </Card>
    </div>
  );
}
