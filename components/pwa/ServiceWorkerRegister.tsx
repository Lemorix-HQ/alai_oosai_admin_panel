"use client";

import { useEffect } from "react";

/**
 * Registers public/sw.js, which the browser requires before it offers to
 * install the panel. Production only: in `next dev` a service worker would
 * outlive hot reloads and serve the offline page through a restarting server.
 */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch((error) => console.error("Service worker registration failed", error));
  }, []);

  return null;
}
