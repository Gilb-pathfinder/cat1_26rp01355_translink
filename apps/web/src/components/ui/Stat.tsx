import { clsx } from "clsx";

export const Stat = ({
  label,
  value,
  className,
  compact = false
}: {
  label: string;
  value: string | number;
  className?: string;
  compact?: boolean;
}) => (
  <div className={clsx("rounded-xl border border-[var(--border)] bg-white", compact ? "p-3" : "p-4", className)}>
    <p className={clsx("uppercase tracking-wide text-[var(--muted)]", compact ? "text-[11px] leading-4" : "text-xs")}>
      {label}
    </p>
    <p className={clsx(compact ? "mt-2 text-xl font-semibold leading-none" : "mt-1 text-2xl font-semibold")}>
      {value}
    </p>
  </div>
);
