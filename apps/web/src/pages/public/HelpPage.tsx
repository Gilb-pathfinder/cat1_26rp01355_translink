import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function HelpPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Help & Support</h1>

      <Card>
        <h3 className="font-semibold">Contact Support</h3>
        <p className="text-sm text-[var(--muted)]">support@translink.rw | +250 780 000 000</p>
      </Card>
      <Card>
        <h3 className="font-semibold">Report Issue</h3>
        <textarea className="mt-2 w-full rounded border p-2" rows={4} placeholder="Describe your issue" />
        <div className="mt-3 flex justify-end"><Button>Submit</Button></div>
      </Card>
    </div>
  );
}



