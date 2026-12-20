import type { CeremonyKey } from '@/src/types/festival';

/** The ceremonies a festival day may hold. Mirrors the API's fixed list (festival/ceremonies.ts). */
export const CEREMONIES: Record<CeremonyKey, { ta: string; en: string }> = {
  vespers: { ta: 'வெஸ்பர்ஸ்', en: 'Vespers' },
  kodi_etram: { ta: 'கொடியேற்றம்', en: 'Kodi Etram (flag hoisting)' },
  aaraathanai: { ta: 'மாலை ஆராதனை', en: 'Evening Aaraathanai' },
  nava_naal_thirupali: { ta: 'நவநாள் திருப்பலி', en: 'Novena Mass (Nava naal thirupali)' },
  thiruvila: { ta: 'திருவிழா', en: 'Thiruvila (feast day)' },
  kodi_irakkam: { ta: 'கொடியிறக்கம்', en: 'Kodi Irakkam (flag lowering)' },
  other: { ta: 'மற்றவை', en: 'Other' },
};

export const CEREMONY_KEYS = Object.keys(CEREMONIES) as CeremonyKey[];
