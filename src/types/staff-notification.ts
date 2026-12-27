/** One alert for the signed-in staff member, as `GET /staff-notifications` returns it. */
export interface StaffNotificationItem {
  id: string;
  kind: "access_code_request" | "family_submission" | string;
  title: string;
  message: string;
  /** A panel path, e.g. /code-issue-management. */
  link: string;
  created_at: string;
  read_at: string | null;
}

export interface StaffNotificationList {
  items: StaffNotificationItem[];
  unread: number;
}

/** What the /staff socket emits as `staff:notification`. */
export type StaffAlertPayload = Omit<StaffNotificationItem, "read_at">;
