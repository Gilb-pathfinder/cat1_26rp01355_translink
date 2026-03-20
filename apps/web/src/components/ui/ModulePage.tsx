import { Card } from "@/components/ui/Card";

export const ModulePage = ({
  title,
  description,
  children
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
}) => {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold">{title}</h2>
        <p className="text-sm text-[var(--muted)]">{description}</p>
      </div>
      <Card>{children || <p className="text-sm text-slate-600">Module scaffold ready for implementation.</p>}</Card>
    </div>
  );
};
