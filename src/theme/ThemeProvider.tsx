"use client";

import { createContext, useCallback, useContext, useEffect, useSyncExternalStore } from "react";

export type ThemeChoice = "light" | "dark" | "system";

const STORAGE_KEY = "theme";

/**
 * Runs in <head> before first paint, so a reader who chose dark never sees a
 * white flash. Mirrors `resolve()` below — keep the two in step.
 */
export const themeInitScript = `(function(){try{var c=localStorage.getItem("${STORAGE_KEY}");var d=c==="dark"||((c!=="light")&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;

function resolve(choice: ThemeChoice): "light" | "dark" {
  if (choice === "system") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return choice;
}

function readChoice(): ThemeChoice {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system"; // storage blocked: follow the OS
  }
}

// A tiny external store: the stored choice and the OS preference are both
// outside React, so the provider subscribes to them rather than copying them
// into state from an effect.
const CHANGED = "theme-change";

function subscribe(cb: () => void) {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", cb);
  window.addEventListener("storage", cb);
  window.addEventListener(CHANGED, cb);
  return () => {
    mq.removeEventListener("change", cb);
    window.removeEventListener("storage", cb);
    window.removeEventListener(CHANGED, cb);
  };
}

interface ThemeContextValue {
  choice: ThemeChoice;
  resolved: "light" | "dark";
  setChoice: (c: ThemeChoice) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const choice = useSyncExternalStore<ThemeChoice>(subscribe, readChoice, () => "system");
  const resolved = useSyncExternalStore<"light" | "dark">(
    subscribe,
    () => resolve(readChoice()),
    () => "light",
  );

  // Keep <html class="dark"> in step (the init script already painted it once).
  useEffect(() => {
    document.documentElement.classList.toggle("dark", resolved === "dark");
  }, [resolved]);

  // Paper is white: drop the dark class while printing, restore it after.
  useEffect(() => {
    const before = () => document.documentElement.classList.remove("dark");
    const after = () => document.documentElement.classList.toggle("dark", resolved === "dark");
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, [resolved]);

  const setChoice = useCallback((c: ThemeChoice) => {
    try {
      if (c === "system") localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, c);
    } catch {
      /* storage blocked: the choice lasts for this page only */
    }
    document.documentElement.classList.toggle("dark", resolve(c) === "dark");
    window.dispatchEvent(new Event(CHANGED));
  }, []);

  return (
    <ThemeContext.Provider value={{ choice, resolved, setChoice }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx;
}
