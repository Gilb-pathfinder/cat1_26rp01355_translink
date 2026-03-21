import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";

type BarcodeDetectorResult = {
  rawValue?: string;
};

type BarcodeDetectorInstance = {
  detect: (source: CanvasImageSource) => Promise<BarcodeDetectorResult[]>;
};

type BarcodeDetectorConstructor = new (options?: { formats?: string[] }) => BarcodeDetectorInstance;

declare global {
  interface Window {
    BarcodeDetector?: BarcodeDetectorConstructor;
    webkitAudioContext?: typeof AudioContext;
  }
}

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
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isBoarding, setIsBoarding] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isStartingCamera, setIsStartingCamera] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [cameraMessage, setCameraMessage] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<BarcodeDetectorInstance | null>(null);
  const frameRef = useRef<number | null>(null);
  const isProcessingRef = useRef(false);
  const audioContextRef = useRef<AudioContext | null>(null);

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

  const stopCamera = () => {
    if (frameRef.current !== null) {
      window.cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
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

  const scanFrame = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const detector = detectorRef.current;

    if (!video || !canvas || !detector || !isCameraOpen) return;

    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && !isProcessingRef.current) {
      const width = video.videoWidth;
      const height = video.videoHeight;

      if (width > 0 && height > 0) {
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");

        if (context) {
          context.drawImage(video, 0, 0, width, height);

          try {
            isProcessingRef.current = true;
            const barcodes = await detector.detect(canvas);
            const detectedValue = barcodes.find((item) => typeof item.rawValue === "string" && item.rawValue.trim().length > 0)?.rawValue?.trim();

            if (detectedValue) {
              setCameraMessage("QR code detected. Validating ticket...");
              stopCamera();
              void handleScanFromPayload(detectedValue);
              return;
            }
          } catch {
            setError("QR camera scanning is not supported on this browser.");
            playErrorSound();
            stopCamera();
            return;
          } finally {
            isProcessingRef.current = false;
          }
        }
      }
    }

    frameRef.current = window.requestAnimationFrame(() => {
      void scanFrame();
    });
  };

  const waitForVideoReady = async (video: HTMLVideoElement) => {
    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        cleanup();
        reject(new Error("Camera preview did not start."));
      }, 2500);

      const handleReady = () => {
        if (video.videoWidth > 0 && video.videoHeight > 0) {
          cleanup();
          resolve();
        }
      };

      const cleanup = () => {
        window.clearTimeout(timeout);
        video.removeEventListener("loadedmetadata", handleReady);
        video.removeEventListener("loadeddata", handleReady);
        video.removeEventListener("canplay", handleReady);
      };

      video.addEventListener("loadedmetadata", handleReady);
      video.addEventListener("loadeddata", handleReady);
      video.addEventListener("canplay", handleReady);
      handleReady();
    });
  };

  const openCameraStream = async () => {
    const video = videoRef.current;
    if (!video) throw new Error("Camera view is not ready.");

    const candidates: MediaStreamConstraints[] = [
      {
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      },
      {
        video: {
          facingMode: "environment"
        },
        audio: false
      },
      {
        video: true,
        audio: false
      }
    ];

    let lastError: unknown = null;

    for (const constraints of candidates) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        video.srcObject = stream;
        await video.play();
        await waitForVideoReady(video);
        return stream;
      } catch (err) {
        lastError = err;
        const currentStream = video.srcObject as MediaStream | null;
        currentStream?.getTracks().forEach((track) => track.stop());
        video.srcObject = null;
      }
    }

    throw lastError instanceof Error ? lastError : new Error("Unable to start camera stream.");
  };

  const handleStartCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Camera access is not supported on this browser.");
      playErrorSound();
      return;
    }

    const BarcodeDetectorApi = window.BarcodeDetector;
    if (!BarcodeDetectorApi) {
      setError("QR camera scanning is not supported on this browser.");
      playErrorSound();
      return;
    }

    setError("");
    setSuccess("");
    setCameraMessage("Starting scanner...");
    setIsStartingCamera(true);

    try {
      detectorRef.current = new BarcodeDetectorApi({ formats: ["qr_code"] });
      const stream = await openCameraStream();
      streamRef.current = stream;
      setIsCameraOpen(true);
      setCameraMessage("Point the camera at the passenger QR code.");
    } catch (err: any) {
      stopCamera();
      setError(err?.message || "Unable to start scanner.");
      setCameraMessage("");
      playErrorSound();
    } finally {
      setIsStartingCamera(false);
    }
  };

  useEffect(() => {
    if (!isCameraOpen) return;

    frameRef.current = window.requestAnimationFrame(() => {
      void scanFrame();
    });

    return () => {
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
    };
  }, [isCameraOpen]);

  useEffect(() => {
    return () => {
      stopCamera();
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
            <Button type="button" variant="outline" onClick={stopCamera}>
              Stop Scanner
            </Button>
          )}
        </div>

        {cameraMessage && <p className="text-sm text-[var(--muted)]">{cameraMessage}</p>}

        {isCameraOpen && (
          <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-[#d7e3db] bg-slate-950">
            <video ref={videoRef} className="aspect-video w-full object-cover" autoPlay muted playsInline />
            <canvas ref={canvasRef} className="hidden" />
          </div>
        )}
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
