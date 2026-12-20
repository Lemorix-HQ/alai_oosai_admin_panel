const TONES: Record<string, { bg: string; fg: string }> = {
  neutral: { bg: "var(--surface-container-high)", fg: "var(--on-surface-variant)" },
  success: { bg: "var(--success-container)", fg: "var(--on-success-container)" },
  warning: { bg: "var(--warning-container)", fg: "var(--on-warning-container)" },
  danger: { bg: "var(--error-container)", fg: "var(--on-error-container)" },
  info: { bg: "var(--primary-container)", fg: "var(--on-primary-container)" },
};

export type Tone = keyof typeof TONES;

export default function StatusPill({
  label,
  tone = "neutral",
  icon,
}: {
  label: string;
  tone?: Tone;
  icon?: string;
}) {
  const t = TONES[tone] ?? TONES.neutral;
  return (
    <span
      className="px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap"
      style={{ backgroundColor: t.bg, color: t.fg }}
    >
      {icon && <span className="material-symbols-outlined text-[14px]">{icon}</span>}
      {label}
    </span>
  );
}
