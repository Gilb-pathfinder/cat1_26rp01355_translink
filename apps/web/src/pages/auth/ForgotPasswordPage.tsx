import { Link } from "react-router-dom";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export default function ForgotPasswordPage() {
  return (
    <div className="grid min-h-screen bg-[#eef6f1] lg:grid-cols-2">
      <section className="hidden p-8 lg:flex lg:flex-col lg:justify-between">
        <div>
          <div className="flex items-center justify-between">
            <Link to="/" className="text-xl font-extrabold text-[var(--primary)]">TransLink Rwanda</Link>
            <nav className="flex items-center gap-4 text-sm">
              <Link to="/" className="text-slate-700 hover:text-[var(--primary)]">Home</Link>
              <Link to="/auth/login" className="rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 font-medium text-slate-700 hover:text-[var(--primary)]">
                Login
              </Link>
            </nav>
          </div>
          <h1 className="mt-6 max-w-md text-4xl font-extrabold leading-tight text-slate-900">
            Recover your account access
          </h1>
          <p className="mt-4 max-w-md text-slate-600">
            Enter your phone number or email to receive reset instructions.
          </p>
        </div>
      </section>

      <section className="flex flex-col p-4">
        <div className="mb-4 flex items-center justify-between lg:hidden">
          <Link to="/" className="text-lg font-extrabold text-[var(--primary)]">TransLink Rwanda</Link>
          <nav className="flex items-center gap-3 text-sm">
            <Link to="/" className="text-slate-700 hover:text-[var(--primary)]">Home</Link>
            <Link to="/auth/login" className="text-[var(--primary)]">Login</Link>
          </nav>
        </div>
        <div className="flex flex-1 items-center justify-center">
          <Card className="w-full max-w-md">
            <p className="text-sm font-medium text-[var(--primary)]">Password Recovery</p>
            <h2 className="mt-1 text-2xl font-bold">Forgot Password</h2>
            <div className="mt-4 grid gap-2">
              <input className="rounded-lg border p-2.5" placeholder="Phone or email" />
              <Button>Send Reset Link</Button>
            </div>
            <div className="mt-3 text-sm">
              <Link to="/auth/login" className="text-[var(--primary)]">Back to login</Link>
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
