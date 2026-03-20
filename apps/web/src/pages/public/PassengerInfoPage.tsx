import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

const schema = z.object({
  passengerName: z.string().min(2),
  phone: z.string().min(9)
});

type FormValues = z.infer<typeof schema>;

type PassengerInfoLocationState = {
  tripId?: string;
  seatId?: string;
  seatNumber?: string;
};

export default function PassengerInfoPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const state = (location.state as PassengerInfoLocationState | null) || null;

  const tripId = searchParams.get("tripId") || state?.tripId || "";
  const seatId = searchParams.get("seatId") || state?.seatId || "";
  const seatNumber = state?.seatNumber || "";

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema)
  });

  const onSubmit = (data: FormValues) => {
    if (!tripId || !seatId) return;

    navigate(`/payment?tripId=${tripId}&seatId=${seatId}`, {
      state: {
        tripId,
        seatId,
        seatNumber,
        passengerName: data.passengerName,
        passengerPhone: data.phone
      }
    });
  };

  if (!tripId || !seatId) {
    return (
      <Card>
        <h1 className="text-2xl font-bold">Passenger Information</h1>
        <p className="mt-3 text-sm text-red-600">Missing trip or seat selection. Please choose a seat first.</p>
        <Link to="/routes" className="mt-3 inline-block">
          <Button variant="outline">Back to Routes</Button>
        </Link>
      </Card>
    );
  }

  return (
    <Card>
      <h1 className="text-2xl font-bold">Passenger Information</h1>
      {seatNumber && <p className="mt-2 text-sm text-[var(--muted)]">Selected seat: {seatNumber}</p>}
      <form className="mt-4 grid gap-2" onSubmit={handleSubmit(onSubmit)}>
        <input className="rounded border p-2" placeholder="Passenger Name" {...register("passengerName")} />
        {errors.passengerName && <p className="text-xs text-red-600">{errors.passengerName.message}</p>}
        <input className="rounded border p-2" placeholder="Phone Number" {...register("phone")} />
        {errors.phone && <p className="text-xs text-red-600">{errors.phone.message}</p>}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Processing..." : "Proceed to Payment"}
        </Button>
      </form>
    </Card>
  );
}
