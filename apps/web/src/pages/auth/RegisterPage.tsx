import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";

const schema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(9),
  password: z.string().min(6),
  confirmPassword: z.string().min(6)
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"]
});

type FormValues = z.infer<typeof schema>;

export default function RegisterPage() {
  const { register, handleSubmit, formState: { isSubmitting, errors } } = useForm<FormValues>({
    resolver: zodResolver(schema)
  });
  const navigate = useNavigate();

  const onSubmit = async (data: FormValues) => {
    await api.post("/auth/register", {
      fullName: data.fullName,
      phone: data.phone,
      password: data.password,
      role: "PASSENGER"
    });
    navigate("/auth/login");
  };

  return (
    <div className="bg-[#eef6f1]">
      <div className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-5 sm:py-5">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_400px]">
          <section className="px-1 py-2 sm:px-2 sm:py-3 lg:px-3 lg:py-4">
            <div className="mt-4 max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--primary)]">Join TransLink</p>
              <h1 className="mt-2 max-w-[13ch] text-3xl font-extrabold leading-[0.95] text-slate-900 sm:max-w-none sm:text-4xl lg:text-5xl">
                Create your account and start booking.
              </h1>
              <p className="mt-3 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
                Register as a passenger to search routes, reserve seats, and manage trips from one place.
              </p>
            </div>
          </section>

          <section className="flex items-center justify-center">
            <Card className="w-full max-w-sm rounded-[20px] border-[#d7e3db] p-4 shadow-[0_16px_40px_rgba(16,34,24,0.08)] sm:p-5">
              <p className="text-sm font-medium text-[var(--primary)]">Passenger Account</p>
              <h2 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">Create Account</h2>
              <p className="mt-2 text-sm leading-5 text-slate-500">
                Fill in your details to create your TransLink account.
              </p>

              <form onSubmit={handleSubmit(onSubmit)} className="mt-4 grid gap-2.5">
                <div>
                  <input className="w-full rounded-xl border border-[#d7e3db] bg-white p-2.5 text-sm outline-none" placeholder="Full name" {...register("fullName")} />
                  {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>}
                </div>
                <div>
                  <input className="w-full rounded-xl border border-[#d7e3db] bg-white p-2.5 text-sm outline-none" placeholder="Phone number" {...register("phone")} />
                  {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>}
                </div>
                <div>
                  <input className="w-full rounded-xl border border-[#d7e3db] bg-white p-2.5 text-sm outline-none" placeholder="Password" type="password" {...register("password")} />
                  {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
                </div>
                <div>
                  <input className="w-full rounded-xl border border-[#d7e3db] bg-white p-2.5 text-sm outline-none" placeholder="Confirm Password" type="password" {...register("confirmPassword")} />
                  {errors.confirmPassword && <p className="mt-1 text-xs text-red-600">{errors.confirmPassword.message}</p>}
                </div>
                <Button type="submit" disabled={isSubmitting} className="mt-1 w-full rounded-xl py-2.5 text-sm">
                  {isSubmitting ? "Creating..." : "Register"}
                </Button>
              </form>

              <div className="mt-3 text-sm text-slate-600">
                <Link to="/auth/login" className="font-medium text-[var(--primary)] hover:underline">Already have account? Login</Link>
              </div>
            </Card>
          </section>
        </div>
      </div>
    </div>
  );
}
