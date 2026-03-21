import { useEffect, useRef, useState } from "react";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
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

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}

const SCANNER_REGION_ID = "staff-qr-reader";

export default function StaffScannerPage() {
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isBoarding, setIsBoarding] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isStartingCamera, setIsStartingCamera] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [cameraMessage, setCameraMessage] = useState("");
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const hasHandledScanRef = useRef(false);

  const playTone = (frequency: number, duration: number, type: OscillatorType) => {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    const context = audioContextRef.current ?? new AudioContextClass();
    audioContextRef.current = context;

    const oscillator = context.createOscillator();
    const gainNode = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, context.currentTime);
    gainNode.gain.setValueAtTime(0.0001, context.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
    oscillator.connect(gainNode);
    gainNode.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
  };

  const playSuccessSound = () => {
    playTone(880, 0.12, "sine");
    window.setTimeout(() => playTone(1174, 0.12, "sine"), 110);
  };

  const playErrorSound = () => {
    playTone(320, 0.18, "sawtooth");
  };

  const stopCamera = async () => {
    const scanner = scannerRef.current;
    scannerRef.current = null;
    hasHandledScanRef.current = false;

    if (scanner) {
      try {
        if (scanner.isScanning) {
          await scanner.stop();
        }
      } catch {
        // Ignore scanner stop failures during cleanup.
      }

      try {
        scanner.clear();
      } catch {
        // Ignore clear failures during cleanup.
      }
    }

    setIsCameraOpen(false);
    setIsStartingCamera(false);
  };

  const handleScanFromPayload = async (payload: string) => {
    const trimmedPayload = payload.trim();
    if (!trimmedPayload) return;

    setIsScanning(true);
    setError("");
    setSuccess("");
    setScanResult(null);
    try {
      const response = await api.post<ScanResult>("/staff/scan", { qrCodePayload: trimmedPayload });
      setScanResult(response.data);

      if (response.data.booking.status === "PAID") {
        setIsBoarding(true);
        await api.post(`/staff/board/${response.data.booking.id}`);
        setScanResult({
          ...response.data,
          booking: {
            ...response.data.booking,
            status: "USED"
          }
        });
        setSuccess("Ticket scanned and marked as used.");
        playSuccessSound();
      } else {
        setSuccess("Ticket scanned successfully.");
        playSuccessSound();
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || "Scan failed.");
      playErrorSound();
    } finally {
      setIsScanning(false);
      setIsBoarding(false);
    }
  };

  const handleStartCamera = async () => {
    setError("");
    setSuccess("");
    setCameraMessage("Starting scanner...");
    setIsStartingCamera(true);
    hasHandledScanRef.current = false;

    const scanner = new Html5Qrcode(SCANNER_REGION_ID, {
      formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
      useBarCodeDetectorIfSupported: false,
      verbose: false
    });

    scannerRef.current = scanner;

    const scanConfig = {
      fps: 10,
      qrbox: { width: 160, height: 160 },
      aspectRatio: 1.7778,
      disableFlip: false,
      videoConstraints: {
        facingMode: "environment"
      }
    };

    try {
      await scanner.start(
        { facingMode: "environment" },
        scanConfig,
        (decodedText) => {
          if (hasHandledScanRef.current) return;
          hasHandledScanRef.current = true;
          setCameraMessage("QR code detected. Validating ticket...");
          void stopCamera().then(() => handleScanFromPayload(decodedText));
        },
        () => {
          // Ignore frame-level decode misses.
        }
      );

      setIsCameraOpen(true);
      setCameraMessage("Point the camera at the passenger QR code.");
    } catch (firstError) {
      try {
        await scanner.start(
          { facingMode: "user" },
          { ...scanConfig, videoConstraints: { facingMode: "user" } },
          (decodedText) => {
            if (hasHandledScanRef.current) return;
            hasHandledScanRef.current = true;
            setCameraMessage("QR code detected. Validating ticket...");
            void stopCamera().then(() => handleScanFromPayload(decodedText));
          },
          () => {
            // Ignore frame-level decode misses.
          }
        );

        setIsCameraOpen(true);
        setCameraMessage("Point the camera at the passenger QR code.");
      } catch (secondError: any) {
        await stopCamera();
        const message = secondError?.message || (firstError as Error)?.message || "Unable to start scanner.";
        setError(message);
        setCameraMessage("");
        playErrorSound();
      }
    } finally {
      setIsStartingCamera(false);
    }
  };

  useEffect(() => {
    return () => {
      void stopCamera();
      audioContextRef.current?.close().catch(() => undefined);
    };
  }, []);

  const handleBoard = async () => {
    if (!scanResult?.booking?.id) return;
    setIsBoarding(true);
    setError("");
    setSuccess("");
    try {
      await api.post(`/staff/board/${scanResult.booking.id}`);
      setSuccess("Passenger boarded successfully.");
      setScanResult((prev) => (prev ? { ...prev, booking: { ...prev.booking, status: "USED" } } : prev));
      playSuccessSound();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to mark boarded.");
      playErrorSound();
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
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => void handleStartCamera()} disabled={isStartingCamera || isCameraOpen || isScanning}>
            {isStartingCamera ? "Opening Scanner..." : isCameraOpen ? "Scanner Ready" : "Scan Ticket"}
          </Button>
          {isCameraOpen && (
            <Button type="button" variant="outline" onClick={() => void stopCamera()}>
              Stop Scanner
            </Button>
          )}
        </div>

        {cameraMessage && <p className="text-sm text-[var(--muted)]">{cameraMessage}</p>}

        <div className="w-full max-w-[260px] overflow-hidden rounded-2xl border border-[#d7e3db] bg-slate-950">
          <div id={SCANNER_REGION_ID} className="min-h-[180px] [&_video]:h-full [&_video]:w-full [&_video]:object-cover" />
        </div>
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
            {isBoarding ? "Boarding..." : "Mark as Used"}
          </Button>
        </Card>
      )}
    </div>
  );
}

