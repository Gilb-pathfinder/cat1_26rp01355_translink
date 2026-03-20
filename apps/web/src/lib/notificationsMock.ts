export type NotificationAlert = {
  id: string;
  title: string;
  detail: string;
  time: string;
  type: string;
};

export const notificationsAlerts: NotificationAlert[] = [
  {
    id: "agency-approval",
    title: "New Agency Approval Request",
    detail: "Kigali Express submitted documents for verification.",
    time: "2 mins ago",
    type: "Action Required"
  },
  {
    id: "payment-delay",
    title: "Payment Gateway Delay",
    detail: "Mobile money settlement queue is slower than expected.",
    time: "12 mins ago",
    type: "Warning"
  },
  {
    id: "high-traffic",
    title: "High Traffic Notice",
    detail: "Trip booking volume increased by 27% in the last hour.",
    time: "25 mins ago",
    type: "Info"
  },
  {
    id: "weekly-report",
    title: "Weekly Revenue Report Ready",
    detail: "Finance summary report is generated and available for export.",
    time: "1 hour ago",
    type: "Update"
  }
];

export const notificationsStats = {
  unread: 8,
  actionRequired: 3,
  resolvedToday: 14
};

