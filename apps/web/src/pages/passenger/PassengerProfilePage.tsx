import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";
import { useAuth } from "@/context/AuthProvider";

type ProfileResponse = {
  id: string;
  fullName: string;
  phone: string;
  email?: string | null;
  role: string;
  createdAt?: string;
};

export default function PassengerProfilePage() {
  const { user, token, login } = useAuth();
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const loadProfile = async () => {
      setIsLoading(true);
      setError("");
      try {
        const response = await api.get<ProfileResponse>("/passenger/profile");
        setProfile(response.data);
        setFullName(response.data.fullName);
        setPhone(response.data.phone);
        setEmail(response.data.email || "");
      } catch (err: any) {
        setError(err?.response?.data?.message || "Failed to load profile.");
      } finally {
        setIsLoading(false);
      }
    };

    void loadProfile();
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    setError("");
    setSuccess("");
    try {
      const response = await api.put<ProfileResponse>("/passenger/profile", { fullName, phone });
      setProfile((current) => current ? { ...current, ...response.data } : response.data);
      setSuccess("Profile updated.");

      if (token && user) {
        login(token, {
          ...user,
          fullName: response.data.fullName,
          phone: response.data.phone
        });
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to update profile.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-3xl font-extrabold text-slate-900">Profile</h2>
        <p className="text-sm text-[var(--muted)]">Manage your personal account details and contact information.</p>
      </div>
      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {success && <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">{success}</p>}

      <div className="grid gap-4 xl:grid-cols-[0.9fr_1.2fr]">
        <Card>
          <h3 className="text-lg font-bold">Account Summary</h3>
          {isLoading ? (
            <p className="mt-3 text-sm text-[var(--muted)]">Loading profile...</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <tbody>
                  <tr className="border-t border-[#ecf3ef]"><td className="px-2 py-3 font-medium text-slate-800">Role</td><td className="px-2 py-3">{profile?.role || "Passenger"}</td></tr>
                  <tr className="border-t border-[#ecf3ef]"><td className="px-2 py-3 font-medium text-slate-800">Email</td><td className="px-2 py-3">{email || "-"}</td></tr>
                  <tr className="border-t border-[#ecf3ef]"><td className="px-2 py-3 font-medium text-slate-800">Phone</td><td className="px-2 py-3">{phone || "-"}</td></tr>
                  <tr className="border-t border-[#ecf3ef]"><td className="px-2 py-3 font-medium text-slate-800">Member Since</td><td className="px-2 py-3">{profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : "-"}</td></tr>
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="space-y-3">
          <h3 className="text-lg font-bold">Edit Details</h3>
          {isLoading ? (
            <p className="text-sm text-[var(--muted)]">Loading profile...</p>
          ) : (
            <>
              <input className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" />
              <input className="rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number" />
              <input className="rounded-lg border border-[#d7e3db] bg-[#f3f8f5] p-2.5 text-sm text-slate-700" value={email} readOnly placeholder="Email" />
              <Button onClick={() => void handleSave()} disabled={isSaving || !fullName || !phone}>{isSaving ? "Saving..." : "Save Profile"}</Button>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
