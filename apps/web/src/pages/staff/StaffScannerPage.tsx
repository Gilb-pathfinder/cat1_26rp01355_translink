import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";

type ScanResult = {
  valid: boolean;
  booking: {
    id: string;
    bookingRef: string;
    status: string;
    passengerName: string;
    passengerPhone: string;
    seat: { seatNumber: string } | null;
    trip: { departureAt: string; route: { origin: string; destination: string } };
  };
};

export default function StaffScannerPage() {
  const [qrCodePayload, setQrCodePayload] = useState("");
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isBoarding, setIsBoarding] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleScan = async () => {
    setIsScanning(true);
    setError("");
    setSuccess("");
    setScanResult(null);
    try {
      const response = await api.post<ScanResult>("/staff/scan", { qrCodePayload });
      setScanResult(response.data);
      setSuccess("Ticket is valid.");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Scan failed.");
    } finally {
      setIsScanning(false);
    }
  };

  const handleBoard = async () => {
    if (!scanResult?.booking?.id) return;
    setIsBoarding(true);
    setError("");
    setSuccess("");
    try {
      await api.post(`/staff/board/${scanResult.booking.id}`);
      setSuccess("Passenger boarded successfully.");
      setScanResult((prev) => (prev ? { ...prev, booking: { ...prev.booking, status: "USED" } } : prev));
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to mark boarded.");
    } finally {
      setIsBoarding(false);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-3xl font-extrabold text-slate-900">QR Scanner</h2>
      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {success && <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">{success}</p>}

      <Card className="space-y-3">
        <input
          className="w-full rounded-lg border border-[#d7e3db] bg-white p-2.5 text-sm"
          placeholder="Paste ticket QR payload"
          value={qrCodePayload}
          onChange={(e) => setQrCodePayload(e.target.value)}
        />
        <Button onClick={() => void handleScan()} disabled={isScanning || !qrCodePayload.trim()}>
          {isScanning ? "Scanning..." : "Scan Ticket"}
        </Button>
      </Card>

      {scanResult?.booking && (
        <Card className="space-y-2">
          <h3 className="text-lg font-bold">Scan Result</h3>
          <p><b>Booking Ref:</b> {scanResult.booking.bookingRef}</p>
          <p><b>Passenger:</b> {scanResult.booking.passengerName}</p>
          <p><b>Phone:</b> {scanResult.booking.passengerPhone}</p>
          <p><b>Route:</b> {scanResult.booking.trip.route.origin} - {scanResult.booking.trip.route.destination}</p>
          <p><b>Departure:</b> {new Date(scanResult.booking.trip.departureAt).toLocaleString()}</p>
          <p><b>Seat:</b> {scanResult.booking.seat?.seatNumber || "-"}</p>
          <p><b>Status:</b> {scanResult.booking.status}</p>
          <Button onClick={() => void handleBoard()} disabled={isBoarding || scanResult.booking.status !== "PAID"}>
            {isBoarding ? "Boarding..." : "Mark as Boarded"}
          </Button>
        </Card>
      )}
    </div>
  );
}
