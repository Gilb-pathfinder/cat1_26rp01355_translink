import { clsx } from "clsx";

export const Stat = ({
  label,
  value,
  className
}: {
  label: string;
  value: string | number;
  className?: string;
}) => (
  <div className={clsx("rounded-xl border border-[var(--border)] bg-white p-4", className)}>
    <p className="text-xs uppercase tracking-wide text-[var(--muted)]">{label}</p>
    <p className="mt-1 text-2xl font-semibold">{value}</p>
  </div>
);
