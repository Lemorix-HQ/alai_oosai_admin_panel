"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getPushKeyAction,
  removePushSubscriptionAction,
  savePushSubscriptionAction,
} from "@/src/actions/staff-notifications.actions";
import { useStaffRealtime } from "./StaffRealtimeProvider";
import type { StaffAlertPayload } from "@/src/types";

function keyBytes(base64Url: string): Uint8Array<ArrayBuffer> {
  const padded = (base64Url + "=".repeat((4 - (base64Url.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function registration() {
  if (!("serviceWorker" in navigator)) return undefined;
  // getRegistration, not .ready: with no worker registered (next dev) .ready never settles.
  return navigator.serviceWorker.getRegistration();
}

/**
 * Show an alert as a system notification while the panel is open but hidden.
 * Same `tag` as the push the worker may also receive, so it appears once.
 */
export function useHiddenTabAlerts() {
  const { onAlert } = useStaffRealtime();
  useEffect(
    () =>
      onAlert(async (alert: StaffAlertPayload) => {
        if (!document.hidden || typeof Notification === "undefined") return;
        if (Notification.permission !== "granted") return;
        const reg = await registration();
        const options = { body: alert.message, tag: alert.id, icon: "/icons/icon-192.png", data: { link: alert.link } };
        if (reg) await reg.showNotification(alert.title, options);
        else new Notification(alert.title, options);
      }),
    [onAlert],
  );
}

/** Turning desktop alerts on or off for this browser. Prompts only from `enable()`. */
export function useDesktopAlerts() {
  const supported = typeof window !== "undefined" && "Notification" in window;
  const [permission, setPermission] = useState<NotificationPermission>(
    supported ? Notification.permission : "denied",
  );
  const [subscribed, setSubscribed] = useState(false);
  const [pushReady, setPushReady] = useState(true);

  useEffect(() => {
    if (!supported) return;
    void registration().then((reg) => reg?.pushManager?.getSubscription()).then((s) => setSubscribed(!!s));
  }, [supported]);

  const enable = useCallback(async () => {
    if (!supported) return;
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result !== "granted") return;

    const key = (await getPushKeyAction()).data?.key ?? null;
    const reg = await registration();
    if (!key || !reg?.pushManager) {
      setPushReady(false);
      return;
    }
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes(key),
    });
    const json = sub.toJSON() as { endpoint?: string; keys?: { p256dh: string; auth: string } };
    if (json.endpoint && json.keys) {
      await savePushSubscriptionAction({ endpoint: json.endpoint, keys: json.keys });
      setSubscribed(true);
      setPushReady(true);
    }
  }, [supported]);

  const disable = useCallback(async () => {
    const sub = await (await registration())?.pushManager?.getSubscription();
    if (sub) {
      await removePushSubscriptionAction(sub.endpoint);
      await sub.unsubscribe();
    }
    setSubscribed(false);
  }, []);

  return { supported, permission, subscribed, pushReady, enable, disable };
}
