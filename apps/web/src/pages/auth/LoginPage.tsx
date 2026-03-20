import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { api } from "@/services/api";
import { useAuth } from "@/context/AuthProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

const schema = z.object({
  phone: z.string().min(9),
  password: z.string().min(6)
});

type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const [authError, setAuthError] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({ resolver: zodResolver(schema) });
  const { login } = useAuth();
  const navigate = useNavigate();

  const onSubmit = async (data: FormValues) => {
    setAuthError("");

    try {
      const response = await api.post("/auth/login", data);
      login(response.data.token, response.data.user);
      const role = response.data.user.role;
      const target = role === "PASSENGER" ? "/passenger" : role === "AGENCY" ? "/agency" : role === "STAFF" ? "/staff" : "/admin";
      navigate(target);
    } catch (err: any) {
      setAuthError(err?.response?.data?.message || "Invalid phone number or password.");
    }
  };

  return (
    <div className="bg-[#eef6f1]">
      <div className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-5 sm:py-5">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_400px]">
          <section className="px-1 py-2 sm:px-2 sm:py-3 lg:px-3 lg:py-4">
            <div className="mt-4 max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--primary)]">Welcome Back</p>
              <h1 className="mt-2 max-w-[13ch] text-3xl font-extrabold leading-[0.95] text-slate-900 sm:max-w-none sm:text-4xl lg:text-5xl">
                Sign in and continue booking with ease.
              </h1>
              <p className="mt-3 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
                Access your account to book routes, track trips, and manage your TransLink experience from one place.
              </p>
            </div>
          </section>

          <section className="flex items-center justify-center">
            <Card className="w-full max-w-sm rounded-[20px] border-[#d7e3db] p-4 shadow-[0_16px_40px_rgba(16,34,24,0.08)] sm:p-5">
              <p className="text-sm font-medium text-[var(--primary)]">Account Access</p>
              <h2 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">Login to your account</h2>
              <p className="mt-2 text-sm leading-5 text-slate-500">
                Enter your phone number and password to continue.
              </p>

              {authError && <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{authError}</p>}

              <form onSubmit={handleSubmit(onSubmit)} className="mt-4 grid gap-2.5">
                <div>
                  <input className="w-full rounded-xl border border-[#d7e3db] bg-white p-2.5 text-sm outline-none" placeholder="Phone number" {...register("phone")} />
                  {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>}
                </div>
                <div>
                  <input className="w-full rounded-xl border border-[#d7e3db] bg-white p-2.5 text-sm outline-none" placeholder="Password" type="password" {...register("password")} />
                  {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
                </div>
                <Button type="submit" disabled={isSubmitting} className="mt-1 w-full rounded-xl py-2.5 text-sm">
                  {isSubmitting ? "Signing in..." : "Login"}
                </Button>
              </form>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
                <Link to="/auth/register" className="font-medium text-[var(--primary)] hover:underline">Create account</Link>
                <Link to="/auth/forgot-password" className="inline-flex items-center gap-1 text-[var(--primary)] hover:underline">
                  Forgot password
                  <ArrowRight size={14} />
                </Link>
              </div>
            </Card>
          </section>
        </div>
      </div>
    </div>
  );
}
