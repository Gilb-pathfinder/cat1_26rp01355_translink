import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";

type SettingsForm = {
  agencyName: string;
  phone: string;
  email: string;
  website: string;
  slogan: string;
  country: string;
  province: string;
  district: string;
  city: string;
  address: string;
  galleryImages: string[];
};

const emptyForm: SettingsForm = {
  agencyName: "",
  phone: "",
  email: "",
  website: "",
  slogan: "",
  country: "",
  province: "",
  district: "",
  city: "",
  address: "",
  galleryImages: []
};

const inputClassName = "rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm";
const sectionClassName = "space-y-4";

export default function AgencySettingsPage() {
  const [form, setForm] = useState<SettingsForm>(emptyForm);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadSettings = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await api.get<SettingsForm>("/agency/settings");
      setForm({ ...emptyForm, ...response.data, galleryImages: response.data.galleryImages || [] });
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load settings.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await api.put("/agency/settings", form);
      setSuccess("Settings updated.");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to save settings.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const addImage = () => {
    if (!newImageUrl.trim()) return;
    setError("");
    setForm((prev) => ({ ...prev, galleryImages: [...prev.galleryImages, newImageUrl.trim()] }));
    setNewImageUrl("");
  };

  const handleUploadImages = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setIsUploadingImages(true);
    setError("");

    try {
      const fileReaders = Array.from(files).map(
        (file) =>
          new Promise<string>((resolve, reject) => {
            if (!file.type.startsWith("image/")) {
              reject(new Error("Only image files are allowed."));
              return;
            }

            const reader = new FileReader();
            reader.onload = () => {
              if (typeof reader.result === "string") {
                resolve(reader.result);
                return;
              }
              reject(new Error("Failed to read image file."));
            };
            reader.onerror = () => reject(new Error("Failed to read image file."));
            reader.readAsDataURL(file);
          })
      );

      const uploadedImages = await Promise.all(fileReaders);
      setForm((prev) => ({ ...prev, galleryImages: [...prev.galleryImages, ...uploadedImages] }));
      setSuccess(`${uploadedImages.length} image(s) added to gallery.`);
    } catch (err: any) {
      setError(err?.message || "Failed to upload image.");
    } finally {
      setIsUploadingImages(false);
      event.target.value = "";
    }
  };

  const removeImage = (index: number) => {
    setForm((prev) => ({ ...prev, galleryImages: prev.galleryImages.filter((_, i) => i !== index) }));
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-3xl font-extrabold text-slate-900">Agency Settings</h2>
        <p className="text-sm text-[var(--muted)]">Manage company profile, contact details, location, and gallery collections.</p>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {success && <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">{success}</p>}

      <form className="grid gap-4 xl:grid-cols-[1fr_1fr]" onSubmit={handleSave}>
        <Card className={sectionClassName}>
          <div>
            <h3 className="text-lg font-bold">Profile Collection</h3>
            <p className="text-sm text-[var(--muted)]">Basic company identity and public business details.</p>
          </div>
          {isLoading ? (
            <p className="text-sm text-[var(--muted)]">Loading settings...</p>
          ) : (
            <div className="grid gap-3">
              <input className={inputClassName} placeholder="Agency Name" value={form.agencyName} onChange={(e) => setForm((p) => ({ ...p, agencyName: e.target.value }))} required />
              <input className={inputClassName} placeholder="Phone" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
              <input className={inputClassName} type="email" placeholder="Email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
              <input className={inputClassName} placeholder="Website" value={form.website} onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))} />
              <textarea className={inputClassName} rows={4} placeholder="Slogan / About the agency" value={form.slogan} onChange={(e) => setForm((p) => ({ ...p, slogan: e.target.value }))} />
            </div>
          )}
        </Card>

        <Card className={sectionClassName}>
          <div>
            <h3 className="text-lg font-bold">Location Collection</h3>
            <p className="text-sm text-[var(--muted)]">Where the agency operates and how passengers can find it.</p>
          </div>
          {isLoading ? (
            <p className="text-sm text-[var(--muted)]">Loading settings...</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <input className={inputClassName} placeholder="Country" value={form.country} onChange={(e) => setForm((p) => ({ ...p, country: e.target.value }))} />
              <input className={inputClassName} placeholder="Province" value={form.province} onChange={(e) => setForm((p) => ({ ...p, province: e.target.value }))} />
              <input className={inputClassName} placeholder="District" value={form.district} onChange={(e) => setForm((p) => ({ ...p, district: e.target.value }))} />
              <input className={inputClassName} placeholder="City" value={form.city} onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))} />
              <input className={`${inputClassName} sm:col-span-2`} placeholder="Address" value={form.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} />
            </div>
          )}
        </Card>

        <Card className={`${sectionClassName} xl:col-span-2`}>
          <div>
            <h3 className="text-lg font-bold">Gallery Collection</h3>
            <p className="text-sm text-[var(--muted)]">Maintain photos used across the landing page and agency profile areas.</p>
          </div>
          {isLoading ? (
            <p className="text-sm text-[var(--muted)]">Loading settings...</p>
          ) : (
            <>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <label className="inline-flex cursor-pointer items-center rounded-lg border border-[#d7e3db] bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                  {isUploadingImages ? "Uploading..." : "Upload From Computer"}
                  <input type="file" accept="image/*" multiple className="hidden" onChange={handleUploadImages} disabled={isUploadingImages} />
                </label>
                <div className="flex flex-1 flex-col gap-2 sm:flex-row">
                  <input className="flex-1 rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" placeholder="https://image-url..." value={newImageUrl} onChange={(e) => setNewImageUrl(e.target.value)} />
                  <Button type="button" variant="outline" onClick={addImage}>Add Image URL</Button>
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {form.galleryImages.map((url, index) => (
                  <div key={`${url}-${index}`} className="rounded-lg border border-[#d7e3db] bg-white p-2">
                    <img src={url} alt={`Gallery ${index + 1}`} className="h-28 w-full rounded object-cover" />
                    <button type="button" className="mt-2 text-xs text-red-600" onClick={() => removeImage(index)}>Remove</button>
                  </div>
                ))}
                {form.galleryImages.length === 0 && <p className="text-sm text-[var(--muted)]">No gallery images added yet.</p>}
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
