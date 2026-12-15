/** The Sunday documents. Dates are yyyy-mm-dd; times are HH:mm. */

export interface Leader {
  kind: 'anbiyam' | 'sodality' | 'text';
  ref_id?: string;
  text_ta: string;
}

export interface ScheduleRow {
  key: string;
  time: string | null;
  text_ta: string;
  church_id: string | null;
  row_type: 'mass' | 'service' | 'note';
  source: 'slot' | 'exception' | 'entry' | 'gathering' | 'manual';
  leader: Leader | null;
  slot_id?: string;
  exception_id?: string;
}

export interface ScheduleDayView {
  date: string;
  weekday_ta: string;
  title_ta: string | null;
  title_computed: string | null;
  rows: ScheduleRow[];
  /** The finalised schedule (its Sunday) that locks this date, or null. */
  locked_by?: string | null;
  /** The office's stored edits for this date; a new edit is merged into these. */
  stored: { title_ta: string | null; row_edits: RowEdit[]; added_rows: AddedRow[]; removed_keys: string[] };
}

export interface Schedule {
  from: string;
  to: string;
  days: ScheduleDayView[];
}

export interface RowEdit { key: string; text_ta?: string; leader?: Leader | null; /** for the edit history only */ label?: string }
export interface AddedRow { key: string; time: string | null; text_ta: string; church_id: string | null; leader?: Leader | null }

export interface ScheduleDayPatch {
  title_ta?: string | null;
  row_edits?: RowEdit[];
  added_rows?: AddedRow[];
  removed_keys?: string[];
  /** One-row operations, applied atomically on the server. */
  row_edit?: RowEdit;
  add_row?: AddedRow;
  update_added_row?: AddedRow;
  remove_added_key?: string;
  remove_key?: string;
  /** The hidden row as shown, for the edit history only. */
  label?: string;
}

export type PackDoc = 'schedule' | 'banns' | 'intentions' | 'announcements';

export interface DocState {
  status: 'draft' | 'final';
  finalised_at?: string | null;
  announcement_id?: string | null;
  published_at?: string | null;
  from?: string;
  to?: string;
  departed_only?: boolean;
}

export interface Pack {
  sunday: string;
  docs: Record<PackDoc, DocState>;
}

export interface IntentionsDoc {
  from: string;
  to: string;
  departed_only: boolean;
  generated_at: string;
  days: {
    date: string;
    weekday_ta: string;
    masses: { time: string; name_ta: string; church_id: string | null; groups: { reason_ta: string | null; is_departed: boolean; names: string[] }[] }[];
  }[];
}

export interface BannsDoc {
  sunday: string;
  couples: { entry_id: string; wedding_date: string; reading_date: string; lines: string[] }[];
  closing: string;
}

export interface SundayNotice {
  _id: string;
  text_ta: string;
  churches: 'all' | (string | null)[];
  first_sunday: string;
  last_sunday: string | null;
  sort_order: number;
  source_entry_id?: string | null;
}

export interface NoticePayload {
  text_ta: string;
  churches?: 'all' | (string | null)[];
  first_sunday: string;
  last_sunday?: string | null;
  sort_order?: number;
  source_entry_id?: string;
}

export interface AnnouncementsDoc {
  sunday: string;
  title_ta: string | null;
  pages: { church_id: string | null; church_ta: string; date: string; leaders_this: string[]; leaders_next: string[]; items: string[] }[];
}

export interface WordingLine {
  key: string;
  group: 'sunday' | 'title' | 'banns' | 'schedule' | 'announcements' | 'intentions' | 'time';
  label_en: string;
  default_ta: string;
  /** The parish's own line, or null for the default. */
  value_ta: string | null;
}

export interface HistoryEntry {
  at: string;
  actor: string | null;
  action: string;
  date: string;
  before: Record<string, unknown>;
  after: Record<string, unknown>;
}
