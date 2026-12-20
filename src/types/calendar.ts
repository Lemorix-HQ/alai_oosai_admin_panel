/** Mirrors the backend's EntryView (parish-calendar/entries.service.ts). Dates are yyyy-mm-dd. */
export type CalendarCategory =
  | 'feast' | 'banns' | 'funeral' | 'sacrament' | 'sodality'
  | 'collection' | 'diocese' | 'council' | 'office' | 'general';

export interface BannsDetails {
  groom_name_ta: string;
  groom_parents_ta: string;
  groom_parish_ta: string;
  bride_name_ta: string;
  bride_parents_ta: string;
  bride_parish_ta: string;
  /** The wedding day. A banns row's own `date` is the reading Sunday, not this. */
  wedding_date: string | null;
  /** 1-3 reading Sundays, yyyy-mm-dd, each before the wedding. Absent on rows made before flexible banns. */
  reading_dates?: string[];
  /** True when the office chose the Sundays instead of taking the suggested ones. */
  reading_dates_custom?: boolean;
  /** Structured partners (entries made since the Sunday documents); the flat fields above are derived from them. */
  groom?: BannsPartner;
  bride?: BannsPartner;
}

export interface BannsPartner {
  name_ta: string;
  father_ta: string;
  mother_ta: string;
  home: 'our_parish' | 'other';
  anbiyam_id?: string;
  anbiyam_ta?: string;
  diocese_ta?: string;
  parish_ta?: string;
  church_ta?: string;
}

export interface CalendarEntry {
  _id: string;
  /** Set when the entry is a day of a festival: it is edited only in Festivals. */
  festival_id?: string | null;
  date: string;
  end_date: string | null;
  time?: string | null;
  substation_id?: string | null;
  category: CalendarCategory;
  title_ta: string;
  title_en?: string | null;
  details_ta?: string | null;
  details_en?: string | null;
  announce_on_sunday: boolean;
  show_in_app: boolean;
  sodality_id?: string | null;
  banns?: BannsDetails;
  /** Banns only: which of the three readings this row is. */
  banns_reading?: 1 | 2 | 3;
  /** Banns only: how many readings this wedding has (1-3). */
  banns_total?: 1 | 2 | 3;
}

/** Mirrors the backend's announcement sheet (parish-calendar/schemas/announcement-sheet.schema.ts). */
export interface SheetLine { text_ta: string; text_en?: string; source_ref?: string }
export interface SheetSectionData { key: string; title_ta: string; lines: SheetLine[] }
export interface AnnouncementSheet {
  sunday: string;
  status: 'draft' | 'final';
  sections: SheetSectionData[];
  /** True once the draft was changed by hand; regenerating then needs confirm_replace. */
  edited: boolean;
  announcement_id?: string | null;
  updatedAt?: string;
  generated_at?: string;
}
