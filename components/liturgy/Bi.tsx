/** A bilingual label: Tamil first, English beneath in smaller muted text. */
export default function Bi({
  ta,
  en,
  className = "",
}: {
  ta: string;
  en?: string | null;
  className?: string;
}) {
  return (
    <span className={`inline-flex flex-col leading-tight ${className}`}>
      <span>{ta}</span>
      {en ? <span className="text-[11px] font-normal text-on-surface-variant">{en}</span> : null}
    </span>
  );
}
