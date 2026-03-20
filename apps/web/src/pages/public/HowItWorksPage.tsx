import { Card } from "@/components/ui/Card";

const steps = ["Search Route", "Select Seat", "Pay", "Receive QR Ticket", "Scan & Board"];

export default function HowItWorksPage() {
  return (
    <div>
      <h1 className="text-3xl font-bold">How It Works</h1>
      <div className="mt-4 grid gap-3 md:grid-cols-5">
        {steps.map((s, i) => (
          <Card key={s}>
            <p className="text-xs text-[var(--muted)]">Step {i + 1}</p>
            <p className="font-semibold">{s}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
