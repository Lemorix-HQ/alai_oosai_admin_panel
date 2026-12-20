/** A bilingual label: Tamil first, English beneath in smaller text. The English inherits the parent colour (dimmed by opacity), so it stays readable inside coloured buttons.. */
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
      {en ? <span className="text-[11px] font-normal opacity-80">{en}</span> : null}
    </span>
  );
}
