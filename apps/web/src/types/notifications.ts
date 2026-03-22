export type AdminNotification = {
  id: string;
  title: string;
  detail: string;
  type: "Action Required" | "Warning" | "Info" | "Update";
  createdAt: string;
  time: string;
  isRead: boolean;
};

export type AdminNotificationsStats = {
  unread: number;
  actionRequired: number;
  resolvedToday: number;
};

export type AdminNotificationsResponse = {
  notifications: AdminNotification[];
  stats: AdminNotificationsStats;
};
