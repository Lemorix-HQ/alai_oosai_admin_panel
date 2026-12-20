"use client";

interface LanguageToggleProps {
  tamilMode: boolean;
  onToggle: () => void;
}

export default function LanguageToggle({ tamilMode, onToggle }: LanguageToggleProps) {
  return (
    <div
      className="flex items-center gap-3 mb-6 px-4 py-2.5 rounded-lg"
      style={{ backgroundColor: "var(--surface-container-low)" }}
    >
      <span className="material-symbols-outlined text-base" style={{ color: "var(--on-surface-variant)" }}>
        translate
      </span>
      <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--on-surface-variant)" }}>
        Input Language
      </span>
      <div
        className="flex rounded-lg overflow-hidden border ml-auto"
        style={{ borderColor: "var(--primary)" }}
      >
        <button
          type="button"
          className="px-4 py-1.5 text-sm font-bold transition-all"
          style={{
            backgroundColor: tamilMode ? "var(--primary)" : "transparent",
            color: tamilMode ? "var(--on-primary)" : "var(--primary)",
          }}
          onClick={() => { if (!tamilMode) onToggle(); }}
        >
          த Tamil
        </button>
        <button
          type="button"
          className="px-4 py-1.5 text-sm font-bold transition-all"
          style={{
            backgroundColor: !tamilMode ? "var(--primary)" : "transparent",
            color: !tamilMode ? "var(--on-primary)" : "var(--primary)",
          }}
          onClick={() => { if (tamilMode) onToggle(); }}
        >
          A English
        </button>
      </div>
    </div>
  );
}
