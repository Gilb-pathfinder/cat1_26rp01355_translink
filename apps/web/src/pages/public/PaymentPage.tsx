import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { api } from "@/services/api";
import { useAuth } from "@/context/AuthProvider";

type TripDetails = {
  id: string;
  company: string;
  origin: string;
  destination: string;
  departureAt: string;
  arrivalAt: string;
  price: number;
  bus: { id: string; plateNumber: string; model: string };
};

type PaymentMethod = "MTN_MOMO" | "AIRTEL_MONEY" | "CARD" | "USSD";

type PaymentLocationState = {
  tripId?: string;
  seatId?: string;
  seatNumber?: string;
  passengerName?: string;
  passengerPhone?: string;
  passengerEmail?: string;
  passengerIdNo?: string;
};

export default function PaymentPage() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const state = (location.state as PaymentLocationState | null) || null;

  const tripId = searchParams.get("tripId") || state?.tripId || "";
  const seatId = searchParams.get("seatId") || state?.seatId || "";
  const seatNumber = state?.seatNumber || "";
  const passengerName = state?.passengerName || "";
  const passengerPhone = state?.passengerPhone || "";
  const passengerEmail = state?.passengerEmail;
  const passengerIdNo = state?.passengerIdNo;

  const [trip, setTrip] = useState<TripDetails | null>(null);
  const [isLoadingTrip, setIsLoadingTrip] = useState(true);
  const [method, setMethod] = useState<PaymentMethod>("MTN_MOMO");
  const [payerPhone, setPayerPhone] = useState(passengerPhone);
  const [isPaying, setIsPaying] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!tripId) {
      setIsLoadingTrip(false);
      return;
    }

    const loadTrip = async () => {
      setIsLoadingTrip(true);
      try {
        const response = await api.get<TripDetails>(`/public/trips/${tripId}`);
        setTrip(response.data);
      } catch {
        setTrip(null);
      } finally {
        setIsLoadingTrip(false);
      }
    };

    void loadTrip();
  }, [tripId]);

  const handlePay = async () => {
    if (!tripId || !seatId) {
      setError("Missing trip or seat details. Please restart booking.");
      return;
    }
    if (!passengerName || !passengerPhone) {
      setError("Missing passenger details. Please fill passenger information first.");
      return;
    }
    if (!token || !user || user.role !== "PASSENGER") {
      setError("Please login as a passenger to complete payment.");
      return;
    }
    if (!payerPhone || payerPhone.length < 9) {
      setError("Enter a valid payer phone number.");
      return;
    }

    setIsPaying(true);
    setError("");
    try {
      const bookingRes = await api.post("/passenger/bookings", {
        tripId,
        seatId,
        passengerName,
        passengerPhone,
        passengerEmail,
        passengerIdNo
      });

      const paymentRes = await api.post(`/passenger/bookings/${bookingRes.data.id}/pay`, {
        method,
        payerPhone
      });

      navigate("/ticket-confirmation", {
        state: {
          bookingId: bookingRes.data.id,
          bookingRef: bookingRes.data.bookingRef,
          qrCodePayload: bookingRes.data.qrCodePayload,
          seatNumber,
          route: trip ? `${trip.origin} - ${trip.destination}` : "",
          departure: trip?.departureAt,
          busCompany: trip?.company,
          passenger: passengerName,
          phone: passengerPhone,
          amount: paymentRes.data.amount,
          paymentMethod: method,
          providerRef: paymentRes.data.providerRef
        }
      });
    } catch (err: any) {
      setError(err?.response?.data?.message || "Payment failed. Please try again.");
    } finally {
      setIsPaying(false);
    }
  };

  if (!tripId || !seatId) {
    return (
      <Card>
        <h1 className="text-2xl font-bold">Payment</h1>
        <p className="mt-3 text-sm text-red-600">Missing trip/seat. Please start from seat selection.</p>
        <Link to="/routes" className="mt-3 inline-block">
          <Button variant="outline">Back to Routes</Button>
        </Link>
      </Card>
    );
  }

  return (
    <Card>
      <h1 className="text-2xl font-bold">Payment</h1>
      {isLoadingTrip ? (
        <p className="mt-3 text-sm text-[var(--muted)]">Loading trip details...</p>
      ) : trip ? (
        <div className="mt-3 grid gap-1 text-sm text-[var(--muted)]">
          <p>Route: {trip.origin} - {trip.destination}</p>
          <p>Seat: {seatNumber || "Selected"}</p>
          <p>Amount: RWF {trip.price.toLocaleString()}</p>
        </div>
      ) : (
        <p className="mt-3 text-sm text-red-600">Trip details unavailable.</p>
      )}
      {!token || !user || user.role !== "PASSENGER" ? (
        <div className="mt-4 rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          Login as a passenger to pay and confirm the booking.
          <div className="mt-2">
            <Link to="/auth/login">
              <Button variant="outline">Go to Login</Button>
            </Link>
          </div>
        </div>
      ) : null}
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      <div className="mt-4 grid gap-2">
        <select className="rounded border p-2" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
          <option value="MTN_MOMO">MTN Mobile Money</option>
          <option value="AIRTEL_MONEY">Airtel Money</option>
          <option value="CARD">Card Payment</option>
          <option value="USSD">USSD (*182# / *185#)</option>
        </select>
        <input className="rounded border p-2" placeholder="Payer phone number" value={payerPhone} onChange={(e) => setPayerPhone(e.target.value)} />
        <Button onClick={() => void handlePay()} disabled={isPaying || !trip}>
          {isPaying ? "Processing Payment..." : "Pay Now"}
        </Button>
      </div>
    </Card>
  );
}
