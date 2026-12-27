"use client";

import { useRouter } from "next/navigation";
import { useStaffRealtime } from "./StaffRealtimeProvider";

/** Alerts that arrive while the panel is open. Clicking one opens the page it is about. */
export default function ToastRegion() {
  const { toasts, dismiss } = useStaffRealtime();
  const router = useRouter();

  if (toasts.length === 0) return null;
  return (
    <div
      className="fixed top-20 right-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2"
      role="region"
      aria-label="New alerts"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className="flex items-start gap-3 rounded-xl border bg-surface-container-lowest p-3 shadow-lg"
        >
          <span className="material-symbols-outlined text-primary mt-0.5">notifications_active</span>
          <button
            type="button"
            className="min-w-0 flex-1 text-left"
            onClick={() => {
              dismiss(t.id);
              router.push(t.link);
            }}
          >
            <p className="text-sm font-semibold text-on-surface">{t.title}</p>
            <p className="text-sm text-on-surface-variant">{t.message}</p>
          </button>
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            aria-label="Dismiss"
            className="text-on-surface-variant hover:text-primary"
          >
            <span className="material-symbols-outlined text-base">close</span>
          </button>
        </div>
      ))}
    </div>
  );
}
