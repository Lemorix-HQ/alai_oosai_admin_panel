"use client";

import { useTheme } from "@/src/theme/ThemeProvider";

/** Light ⇄ dark. The first press makes an explicit choice; until then the OS decides. */
export default function ThemeToggle() {
  const { resolved, setChoice } = useTheme();
  const toDark = resolved === "light";
  return (
    <button
      type="button"
      onClick={() => setChoice(toDark ? "dark" : "light")}
      aria-label={toDark ? "Switch to dark theme" : "Switch to light theme"}
      title={toDark ? "Dark theme" : "Light theme"}
      className="lift-sm shrink-0 w-9 h-9 flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container hover:text-primary transition-colors"
    >
      <span className="material-symbols-outlined">{toDark ? "dark_mode" : "light_mode"}</span>
    </button>
  );
}
