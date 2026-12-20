import Link from "next/link";

export default function StatCard({
  label,
  value,
  icon,
  href,
  hint,
}: {
  label: string;
  value: string | number;
  icon?: string;
  href?: string;
  hint?: string;
}) {
  const body = (
    <div
      className={`bg-surface-container-lowest rounded-xl border p-4 sm:p-5 h-full shadow-sm ${href ? "lift" : ""}`}
      style={{ borderColor: "var(--outline-variant)" }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">{label}</p>
          <p className="text-2xl font-black mt-1" style={{ color: "var(--primary)" }}>
            {value}
          </p>
          {hint && <p className="text-xs text-on-surface-variant mt-0.5">{hint}</p>}
        </div>
        {icon && (
          <span
            className="material-symbols-outlined shrink-0"
            style={{ color: "var(--secondary)" }}
          >
            {icon}
          </span>
        )}
      </div>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}
