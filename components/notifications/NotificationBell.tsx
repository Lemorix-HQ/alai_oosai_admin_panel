"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/src/session/SessionProvider";
import { formatDateTime } from "@/lib/utils";
import {
  useMarkAllStaffNotificationsRead,
  useMarkStaffNotificationRead,
  useRefreshStaffNotifications,
  useStaffNotifications,
} from "@/src/hooks/useStaffNotifications";
import { useStaffRealtime } from "./StaffRealtimeProvider";
import { useDesktopAlerts, useHiddenTabAlerts } from "./useDesktopAlerts";
import { alertSoundEnabled, playAlertSound, setAlertSoundEnabled } from "./alertSound";
import type { StaffNotificationItem } from "@/src/types";

/** The header bell: unread count, the latest alerts, and where each one leads. */
export default function NotificationBell() {
  const { user } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const { connected, onAlert } = useStaffRealtime();
  const refresh = useRefreshStaffNotifications();
  const { data } = useStaffNotifications();
  const markRead = useMarkStaffNotificationRead();
  const markAll = useMarkAllStaffNotificationsRead();
  const desktop = useDesktopAlerts();
  const [sound, setSound] = useState(alertSoundEnabled);
  useHiddenTabAlerts();

  const items: StaffNotificationItem[] = data?.data?.items ?? [];
  const unread = data?.data?.unread ?? 0;
  const noParish = !user?.parish_id;

  // A new alert over the socket: refetch so the count and list catch up.
  useEffect(() => onAlert(() => void refresh()), [onAlert, refresh]);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const go = (n: StaffNotificationItem) => {
    if (!n.read_at) markRead.mutate(n.id);
    setOpen(false);
    router.push(n.link);
  };

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={unread > 0 ? `${unread} unread alerts` : "Alerts"}
        aria-expanded={open}
        title={connected ? "Alerts (live)" : "Alerts"}
        className="lift-sm relative shrink-0 w-9 h-9 flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container hover:text-primary transition-colors"
      >
        <span className="material-symbols-outlined">notifications</span>
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-error text-on-error text-[10px] font-bold flex items-center justify-center">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border bg-surface-container-lowest shadow-lg z-40">
          <div className="flex items-center justify-between px-3 py-2 border-b">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-on-surface">Alerts</p>
              <button
              type="button"
              onClick={() => {
                const next = !sound;
                setAlertSoundEnabled(next);
                setSound(next);
                if (next) playAlertSound();
              }}
              aria-label={sound ? "Mute alert sound" : "Turn on alert sound"}
              title={sound ? "Sound on — click to mute" : "Sound off — click to turn on"}
              className="text-on-surface-variant hover:text-primary"
            >
              <span className="material-symbols-outlined text-base">{sound ? "volume_up" : "volume_off"}</span>
              </button>
            </div>
            {unread > 0 && (
              <button
                type="button"
                onClick={() => markAll.mutate()}
                className="text-xs text-primary hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>

          <ul className="max-h-96 overflow-y-auto">
            {noParish ? (
              <li className="px-3 py-4 text-sm text-on-surface-variant">
                Choose a parish to receive its alerts.
              </li>
            ) : items.length === 0 ? (
              <li className="px-3 py-4 text-sm text-on-surface-variant">No alerts yet.</li>
            ) : (
              items.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => go(n)}
                    className="w-full text-left px-3 py-2 hover:bg-surface-container flex gap-2"
                  >
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read_at ? "bg-transparent" : "bg-primary"}`}
                      aria-hidden
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-on-surface">{n.title}</span>
                      <span className="block text-sm text-on-surface-variant">{n.message}</span>
                      <span className="block text-xs text-outline">{formatDateTime(n.created_at)}</span>
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>

          {desktop.supported && !noParish && (
            <div className="border-t px-3 py-2 text-xs text-on-surface-variant space-y-1">
              {desktop.permission === "denied" ? (
                <p>Desktop alerts are blocked. Allow notifications for this site in your browser settings.</p>
              ) : desktop.permission === "granted" && (desktop.subscribed || !desktop.pushReady) ? (
                <>
                  <p>
                    {desktop.subscribed
                      ? "Desktop alerts are on, even when this panel is closed."
                      : "Desktop alerts are on while this panel is open. Alerts with the panel closed are not set up on the server."}
                  </p>
                  {desktop.subscribed && (
                    <button type="button" onClick={() => void desktop.disable()} className="text-primary hover:underline">
                      Turn off for this browser
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => void desktop.enable()}
                    className="text-primary font-medium hover:underline"
                  >
                    Enable desktop alerts
                  </button>
                  <p>On iPhone or iPad, add this panel to your Home Screen first.</p>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
