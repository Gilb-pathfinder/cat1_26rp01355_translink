import { Card } from "@/components/ui/Card";
import { Car } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type Point = { x: number; y: number };

const routePath: Point[] = [
  { x: 28, y: 68 },
  { x: 34, y: 62 },
  { x: 40, y: 56 },
  { x: 47, y: 51 },
  { x: 55, y: 47 },
  { x: 62, y: 43 },
  { x: 68, y: 39 },
  { x: 74, y: 36 }
];

export default function LiveBusTrackingPage() {
  const [segmentIndex, setSegmentIndex] = useState(0);
  const [segmentProgress, setSegmentProgress] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSegmentProgress((prev) => {
        const next = prev + 0.03;
        if (next < 1) return next;
        setSegmentIndex((current) => (current + 1) % routePath.length);
        return 0;
      });
    }, 140);

    return () => window.clearInterval(timer);
  }, []);

  const carPosition = useMemo(() => {
    const from = routePath[segmentIndex];
    const to = routePath[(segmentIndex + 1) % routePath.length];
    const x = from.x + (to.x - from.x) * segmentProgress;
    const y = from.y + (to.y - from.y) * segmentProgress;
    return { x, y };
  }, [segmentIndex, segmentProgress]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Live Bus Tracking</h1>
      <Card className="overflow-hidden p-0">
        <div className="relative h-72 w-full sm:h-96">
          <iframe
            title="Kigali Map"
            className="h-full w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            src="https://www.openstreetmap.org/export/embed.html?bbox=30.0019%2C-1.9841%2C30.1219%2C-1.9041&layer=mapnik&marker=-1.9441%2C30.0619"
          />
          <div
            className="pointer-events-none absolute transition-all duration-150 ease-linear"
            style={{
              left: `${carPosition.x}%`,
              top: `${carPosition.y}%`,
              transform: "translate(-50%, -50%)"
            }}
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--primary)] text-white shadow-lg ring-2 ring-white">
              <Car className="h-4 w-4" />
            </div>
          </div>
        </div>
      </Card>
      <Card>
        <p><b>Estimated Arrival:</b> 11:00 AM</p>
        <p className="mt-1 text-sm text-[var(--muted)]">Vehicle is moving on a demo route. Live GPS integration can be added next.</p>
      </Card>
    </div>
  );
}
