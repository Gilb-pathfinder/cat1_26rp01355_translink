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
        <p className="text-sm text-[var(--muted)]">Set company profile, slogan, and gallery images.</p>
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {success && <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">{success}</p>}

      <Card>
        {isLoading ? (
          <p className="text-sm text-[var(--muted)]">Loading settings...</p>
        ) : (
          <form className="grid gap-2" onSubmit={handleSave}>
            <input className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" placeholder="Agency Name" value={form.agencyName} onChange={(e) => setForm((p) => ({ ...p, agencyName: e.target.value }))} required />
            <input className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" placeholder="Phone" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
            <input className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" type="email" placeholder="Email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
            <input className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" placeholder="Website" value={form.website} onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))} />
            <input className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" placeholder="Slogan" value={form.slogan} onChange={(e) => setForm((p) => ({ ...p, slogan: e.target.value }))} />
            <input className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" placeholder="Country" value={form.country} onChange={(e) => setForm((p) => ({ ...p, country: e.target.value }))} />
            <input className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" placeholder="Province" value={form.province} onChange={(e) => setForm((p) => ({ ...p, province: e.target.value }))} />
            <input className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" placeholder="District" value={form.district} onChange={(e) => setForm((p) => ({ ...p, district: e.target.value }))} />
            <input className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" placeholder="City" value={form.city} onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))} />
            <input className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" placeholder="Address" value={form.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} />

            <div className="mt-2 rounded-xl border border-[#d7e3db] p-3">
              <p className="text-sm font-semibold">Company Gallery Images</p>
              <div className="mt-2">
                <label className="inline-flex cursor-pointer items-center rounded-lg border border-[#d7e3db] bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                  {isUploadingImages ? "Uploading..." : "Upload From Computer"}
                  <input type="file" accept="image/*" multiple className="hidden" onChange={handleUploadImages} disabled={isUploadingImages} />
                </label>
              </div>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input className="flex-1 rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" placeholder="https://image-url..." value={newImageUrl} onChange={(e) => setNewImageUrl(e.target.value)} />
                <Button type="button" variant="outline" onClick={addImage}>Add Image URL</Button>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {form.galleryImages.map((url, index) => (
                  <div key={`${url}-${index}`} className="rounded-lg border border-[#d7e3db] bg-white p-2">
                    <img src={url} alt={`Gallery ${index + 1}`} className="h-28 w-full rounded object-cover" />
                    <button type="button" className="mt-2 text-xs text-red-600" onClick={() => removeImage(index)}>Remove</button>
                  </div>
                ))}
              </div>
            </div>

            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving..." : "Save Settings"}</Button>
          </form>
        )}
      </Card>
    </div>
  );
}
