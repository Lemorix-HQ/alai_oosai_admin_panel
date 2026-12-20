/** Mirrors the backend's festival view (festival/festivals.service.ts). Dates are yyyy-mm-dd. */
export type CeremonyKey = 'vespers' | 'kodi_etram' | 'aaraathanai' | 'nava_naal_thirupali' | 'thiruvila' | 'kodi_irakkam' | 'other';
export type FestivalStatus = 'draft' | 'confirmed' | 'held' | 'cancelled';
export type DayRecordStatus = 'held' | 'cancelled' | 'moved';

export interface DayRecord {
  status: DayRecordStatus;
  note?: string;
  recorded_at?: string | null;
}

export interface FestivalDay {
  _id: string;
  date: string;
  ceremony: CeremonyKey;
  time?: string;
  notes_ta?: string;
  notes_en?: string;
  /** The day's entry title and, for a novena Mass, the Mass's name. */
  title_ta?: string;
  title_en?: string;
  /** Novena Mass only: may families book intentions? Left out = yes. */
  accepts_intentions?: boolean;
  record?: DayRecord;
}

export type FestivalRepeat =
  | { type: 'yearly_date'; month: number; day: number }
  | { type: 'yearly_nth'; month: number; weekday: number; week_of_month: 1 | 2 | 3 | 4 | -1 };

export interface Festival {
  _id: string;
  series_id: string;
  /** null = the main church. */
  substation_id: string | null;
  name_ta: string;
  name_en?: string;
  year: number;
  repeat: FestivalRepeat;
  status: FestivalStatus;
  stop_repeat: boolean;
  copied_from_id: string | null;
  days: FestivalDay[];
  start_date: string | null;
  end_date: string | null;
}

/** An existing feast entry a festival would replace. */
export interface OverlapRow {
  entry_id: string;
  date: string;
  end_date: string | null;
  title_ta: string;
  festival_day_id: string;
}
