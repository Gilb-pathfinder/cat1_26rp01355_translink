import { clsx } from "clsx";

export const Button = ({
  className,
  variant = "primary",
  type = "button",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "outline" }) => (
  <button
    type={type}
    className={clsx(
      "rounded-xl px-4 py-2 text-sm font-semibold transition",
      variant === "primary" && "bg-[var(--primary)] text-white hover:bg-[var(--primary-dark)]",
      variant === "outline" && "border border-[var(--border)] bg-white hover:bg-slate-50",
      className
    )}
    {...props}
  />
);
