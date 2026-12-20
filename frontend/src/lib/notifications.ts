import { api, WALLET_BASE } from "@/lib/api";

const PATH = "/api/v1/notifications";

export type NotificationType = "PAYMENT_APPROVED" | "PAYMENT_REJECTED" | "PAYMENT_SETTLED";

// Named AppNotification because the browser already has its own global called Notification.
export interface AppNotification {
  id: string;
  requestId: string; // the payment this message is about
  type: NotificationType;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface NotificationList {
  unreadCount: number;
  items: AppNotification[];
}

export function listNotifications(): Promise<NotificationList> {
  return api<NotificationList>(PATH, { base: WALLET_BASE });
}

export function markNotificationRead(id: string): Promise<unknown> {
  return api(`${PATH}/${id}/read`, { method: "POST", base: WALLET_BASE });
}

export function markAllNotificationsRead(): Promise<unknown> {
  return api(`${PATH}/read-all`, { method: "POST", base: WALLET_BASE });
}