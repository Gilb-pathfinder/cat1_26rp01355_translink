import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";

type SeatRow = {
  id: string;
  seatNumber: string;
  isBooked: boolean;
};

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

export default function SeatSelectionPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tripId = searchParams.get("tripId") || "";
  const [trip, setTrip] = useState<TripDetails | null>(null);
  const [seats, setSeats] = useState<SeatRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedSeatId, setSelectedSeatId] = useState<string>("");

  const selectedSeatNumber = useMemo(
    () => seats.find((seat) => seat.id === selectedSeatId)?.seatNumber || "",
    [seats, selectedSeatId]
  );

  useEffect(() => {
    if (!tripId) {
      setError("Missing trip ID.");
      setIsLoading(false);
      return;
    }

    const loadTripData = async () => {
      setIsLoading(true);
      setError("");
      try {
        const [tripRes, seatsRes] = await Promise.all([
          api.get<TripDetails>(`/public/trips/${tripId}`),
          api.get<SeatRow[]>(`/public/trips/${tripId}/seats`)
        ]);
        setTrip(tripRes.data);
        setSeats(seatsRes.data);
      } catch (err: any) {
        setTrip(null);
        setSeats([]);
        setError(err?.response?.data?.message || "Failed to load trip seats.");
      } finally {
        setIsLoading(false);
      }
    };

    void loadTripData();
  }, [tripId]);

  return (
    <div className="grid gap-4 md:grid-cols-[300px_1fr]">
      <Card>
        <h2 className="text-xl font-bold">Trip Details</h2>
        {isLoading ? (
          <p className="mt-2 text-sm text-[var(--muted)]">Loading trip...</p>
        ) : error ? (
          <p className="mt-2 text-sm text-red-600">{error}</p>
        ) : trip ? (
          <>
            <p className="text-sm text-[var(--muted)]">{trip.origin} to {trip.destination}</p>
            <p className="text-sm text-[var(--muted)]">Date: {new Date(trip.departureAt).toLocaleDateString()}</p>
            <p className="text-sm text-[var(--muted)]">Departure: {new Date(trip.departureAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
            <p className="text-sm text-[var(--muted)]">Bus: {trip.bus.plateNumber}</p>
            <p className="text-sm text-[var(--muted)]">Price: RWF {trip.price.toLocaleString()}</p>
          </>
        ) : (
          <p className="mt-2 text-sm text-[var(--muted)]">Trip not found.</p>
        )}
      </Card>
      <Card>
        <h3 className="mb-3 font-semibold">Seat Map</h3>
        <div className="grid grid-cols-4 gap-2">
          {seats.map((seat) => {
            const isBooked = seat.isBooked;
            return (
              <button
                key={seat.id}
                type="button"
                disabled={isBooked}
                onClick={() => setSelectedSeatId(seat.id)}
                className={`rounded border p-2 text-xs transition ${
                  isBooked
                    ? "cursor-not-allowed border-red-200 bg-red-100 text-red-700"
                    : selectedSeatNumber === seat.seatNumber
                      ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                      : "border-green-200 bg-green-100 text-slate-800 hover:bg-green-200"
                }`}
              >
                {seat.seatNumber}
              </button>
            );
          })}
        </div>
        {!isLoading && !error && seats.length === 0 && (
          <p className="mt-2 text-sm text-[var(--muted)]">No seats configured for this trip.</p>
        )}
        {selectedSeatNumber && <p className="mt-3 text-sm text-[var(--muted)]">Selected seat: {selectedSeatNumber}</p>}
        <Button
          className="mt-4"
          disabled={!selectedSeatId || !tripId}
          onClick={() =>
            navigate(`/passenger-info?tripId=${tripId}&seatId=${selectedSeatId}`, {
              state: { tripId, seatId: selectedSeatId, seatNumber: selectedSeatNumber }
            })
          }
        >
          Continue to Payment
        </Button>
      </Card>
    </div>
  );
}
