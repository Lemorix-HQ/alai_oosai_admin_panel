/** How the parish writes times and dates on the Sunday documents. */

/** '06:30' → 'காலை 6.30', '12:15' → 'மதியம் 12.15', '17:30' → 'மாலை 5.30', '00:30' → 'நள்ளிரவு 12.30'. */
export function printTime(hhmm: string | null | undefined): string {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  const part = h === 0 ? 'நள்ளிரவு' : h < 12 ? 'காலை' : h === 12 ? 'மதியம்' : 'மாலை';
  return `${part} ${h % 12 === 0 ? 12 : h % 12}.${String(m).padStart(2, '0')}`;
}

/** '2026-12-13' → '13-12-2026' (the schedule's header). */
export const dashDate = (iso: string) => `${iso.slice(8, 10)}-${iso.slice(5, 7)}-${iso.slice(0, 4)}`;

/** '2026-12-13' → '13.12.2026' (beside a church's name). */
export const dotDate = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;

export const isSunday = (iso: string) => /^\d{4}-\d{2}-\d{2}$/.test(iso) && new Date(`${iso}T00:00:00Z`).getUTCDay() === 0;

export const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** A printed page shows only `.sheet`: the shell's sidebar, header and controls are hidden. */
export const PRINT_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Noto+Serif+Tamil:wght@400;700&display=swap');
.sheet { font-family: "Noto Serif Tamil", "Latha", "Tamil Sangam MN", "Nirmala UI", serif; color: var(--on-surface); }
@media print {
  @page { size: A4; margin: 14mm; }
  aside, header, .no-print { display: none !important; }
  main > div > :not(.sheet-wrap) { display: none !important; }
  main { margin: 0 !important; padding: 0 !important; min-height: 0 !important; }
  body, main > div { background: var(--surface-container-lowest) !important; }
  main > div { padding: 0 !important; min-height: 0 !important; }
  .sheet { border: 0 !important; box-shadow: none !important; padding: 0 !important; max-width: none !important; }
  .sheet tr, .sheet li { break-inside: avoid; }
  .page-break { break-after: page; }
}
`;
