import { clsx } from "clsx";

export const Card = ({ className, children }: { className?: string; children: React.ReactNode }) => {
  return (
    <div className={clsx("rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-sm", className)}>
      {children}
    </div>
  );
};
