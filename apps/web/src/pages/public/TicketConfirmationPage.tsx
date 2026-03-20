import QRCode from "react-qr-code";
import { Link, useLocation } from "react-router-dom";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

type ConfirmationState = {
  bookingId: string;
  bookingRef: string;
  qrCodePayload: string;
  route?: string;
  seatNumber?: string;
  departure?: string;
  busCompany?: string;
  passenger?: string;
  phone?: string;
  amount?: number;
  paymentMethod?: string;
  providerRef?: string;
};

export default function TicketConfirmationPage() {
  const location = useLocation();
  const ticket = (location.state as ConfirmationState | null) || null;

  if (!ticket) {
    return (
      <Card className="space-y-4">
        <h1 className="text-2xl font-bold">Ticket Confirmation</h1>
        <p className="text-sm text-[var(--muted)]">No ticket data found. Complete a booking first.</p>
        <Link to="/routes">
          <Button variant="outline">Back to Routes</Button>
        </Link>
      </Card>
    );
  }

  const qrValue = ticket.qrCodePayload || ticket.bookingRef || ticket.bookingId;
  const qrMessage = `Ticket ${ticket.bookingRef}: ${qrValue}`;

  const handleSms = () => {
    const smsUrl = `sms:${ticket.phone || ""}?body=${encodeURIComponent(qrMessage)}`;
    window.open(smsUrl, "_self");
  };

  const handleWhatsapp = () => {
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(qrMessage)}`;
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  };

  const handleDownload = () => {
    const svg = document.getElementById("ticket-qr-svg");
    if (!svg) return;

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svg);
    const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `${ticket.bookingRef || ticket.bookingId}-qr.svg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
  };

  return (
    <Card className="space-y-4">
      <h1 className="text-2xl font-bold">Ticket Confirmation</h1>
      <div className="grid gap-1 text-sm">
        <p><b>Booking Ref:</b> {ticket.bookingRef}</p>
        <p><b>Route:</b> {ticket.route || "-"}</p>
        <p><b>Seat Number:</b> {ticket.seatNumber || "-"}</p>
        <p><b>Departure:</b> {ticket.departure ? new Date(ticket.departure).toLocaleString() : "-"}</p>
        <p><b>Bus Company:</b> {ticket.busCompany || "-"}</p>
        <p><b>Passenger:</b> {ticket.passenger || "-"}</p>
        <p><b>Payment Method:</b> {ticket.paymentMethod || "-"}</p>
        <p><b>Amount:</b> {typeof ticket.amount === "number" ? `RWF ${ticket.amount.toLocaleString()}` : "-"}</p>
      </div>
      <div className="w-fit rounded-lg border p-3">
        <QRCode id="ticket-qr-svg" value={qrValue} size={120} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleDownload}>Download Ticket</Button>
        <Button variant="outline" onClick={handleSms}>Send via SMS</Button>
        <Button variant="outline" onClick={handleWhatsapp}>Send via WhatsApp</Button>
      </div>
    </Card>
  );
}
