"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { getSocketTicketAction } from "@/src/actions/staff-notifications.actions";
import type { StaffAlertPayload } from "@/src/types";
import { playAlertSound, unlockAlertSound } from "./alertSound";

export interface Toast {
  id: string;
  title: string;
  message: string;
  link: string;
}

interface StaffRealtimeValue {
  connected: boolean;
  toasts: Toast[];
  dismiss: (id: string) => void;
  /** Subscribe to every alert as it arrives. Returns the unsubscribe. */
  onAlert: (callback: (alert: StaffAlertPayload) => void) => () => void;
  /**
   * Subscribe to "this list changed" pings. The topic is `"*"` after a
   * reconnect, when anything may have been missed. Returns the unsubscribe.
   */
  onRefresh: (callback: (topic: string) => void) => () => void;
}

const Ctx = createContext<StaffRealtimeValue>({
  connected: false,
  toasts: [],
  dismiss: () => undefined,
  onAlert: () => () => undefined,
  onRefresh: () => () => undefined,
});

const TOAST_MS = 8000;
// After the server refuses a connection it does not retry on its own.
const RETRY_AFTER_REFUSAL_MS = 15000;

/**
 * The panel's live line to the API's /staff socket.
 *
 * The session lives in an httpOnly cookie the browser cannot read, so each
 * connection attempt asks the server (a server action) for a one-minute ticket.
 * Mounted with `key={parish_id}` by the layout: switching parish replaces the
 * cookie and remounts this, which reconnects for the new parish.
 */
export function StaffRealtimeProvider({
  socketUrl,
  children,
}: {
  socketUrl: string | null;
  children: React.ReactNode;
}) {
  const [connected, setConnected] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const listeners = useRef(new Set<(alert: StaffAlertPayload) => void>());
  const refreshListeners = useRef(new Set<(topic: string) => void>());

  const dismiss = useCallback((id: string) => {
    setToasts((current) => current.filter((t) => t.id !== id));
  }, []);

  const onAlert = useCallback((callback: (alert: StaffAlertPayload) => void) => {
    listeners.current.add(callback);
    return () => {
      listeners.current.delete(callback);
    };
  }, []);

  const onRefresh = useCallback((callback: (topic: string) => void) => {
    refreshListeners.current.add(callback);
    return () => {
      refreshListeners.current.delete(callback);
    };
  }, []);

  // Browsers allow sound only after a click or key press; the first one unlocks it.
  useEffect(() => {
    const events = ["pointerdown", "keydown"] as const;
    const unlock = () => {
      unlockAlertSound();
      events.forEach((e) => window.removeEventListener(e, unlock));
    };
    events.forEach((e) => window.addEventListener(e, unlock));
    return () => events.forEach((e) => window.removeEventListener(e, unlock));
  }, []);

  useEffect(() => {
    if (!socketUrl) return;

    const socket: Socket = io(`${socketUrl}/staff`, {
      transports: ["websocket", "polling"],
      // A function, so every attempt — including automatic reconnects — carries
      // a ticket that has not expired.
      auth: (give) => {
        getSocketTicketAction()
          .then((res) => give({ ticket: res.data?.ticket ?? "" }))
          .catch(() => give({ ticket: "" }));
      },
    });
    let retry: ReturnType<typeof setTimeout> | undefined;

    let everConnected = false;
    const refresh = (topic: string) => refreshListeners.current.forEach((callback) => callback(topic));

    socket.on("connect", () => {
      setConnected(true);
      // Changes made while the line was down were never announced.
      if (everConnected) refresh("*");
      everConnected = true;
    });
    socket.on("staff:refresh", (event: { topic: string }) => refresh(event.topic));
    socket.on("disconnect", (reason) => {
      setConnected(false);
      if (reason === "io server disconnect") {
        retry = setTimeout(() => socket.connect(), RETRY_AFTER_REFUSAL_MS);
      }
    });
    socket.on("staff:notification", (alert: StaffAlertPayload) => {
      setToasts((current) => [
        ...current.filter((t) => t.id !== alert.id),
        { id: alert.id, title: alert.title, message: alert.message, link: alert.link },
      ]);
      setTimeout(() => dismiss(alert.id), TOAST_MS);
      playAlertSound();
      listeners.current.forEach((callback) => callback(alert));
    });

    return () => {
      if (retry) clearTimeout(retry);
      socket.close();
      setConnected(false);
    };
  }, [socketUrl, dismiss]);

  const value = useMemo(
    () => ({ connected, toasts, dismiss, onAlert, onRefresh }),
    [connected, toasts, dismiss, onAlert, onRefresh],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStaffRealtime() {
  return useContext(Ctx);
}
