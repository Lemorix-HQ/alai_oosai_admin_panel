/** Mass intentions. Money is integer paise; dates are yyyy-mm-dd; times are HH:mm. */

export interface MassSlot {
  _id: string;
  weekday: number;
  time: string;
  substation_id?: string | null;
  name_ta: string;
  name_en?: string;
  accepts_intentions: boolean;
  max_names?: number | null;
  is_active: boolean;
  /** Absent on older rows: weekly. */
  recurrence?: 'weekly' | 'monthly';
  /** 1-4, or -1 for the last; set when monthly. */
  week_of_month?: number | null;
  /** A service (rosary, benediction, baptism) never takes intentions. Absent: mass. */
  row_type?: 'mass' | 'service';
}

export interface MassSlotException {
  _id: string;
  date: string;
  kind: 'extra' | 'cancelled';
  slot_id?: string | null;
  time?: string;
  substation_id?: string | null;
  name_ta?: string;
  name_en?: string;
  accepts_intentions?: boolean;
  max_names?: number | null;
  note_ta?: string;
  note_en?: string;
  /** Absent on older rows: treat as true. An inactive exception is ignored by the calendar. */
  is_active?: boolean;
  row_type?: 'mass' | 'service';
}

export interface IntentionReason {
  _id: string;
  name_ta: string;
  name_en?: string;
  sort_order: number;
  is_active: boolean;
}

export interface IntentionTemplate {
  _id: string;
  name_ta: string;
  name_en?: string;
  names_per_set: number;
  /** Integer paise. */
  price_per_set: number;
  max_sets: number;
  masses_count: number;
  reason_ids: string[];
  cutoff_hours: number;
  is_active: boolean;
}

export interface MassOccurrence {
  date: string;
  time: string;
  slot_id: string | null;
  exception_id: string | null;
  substation_id: string | null;
  name_ta: string;
  name_en: string | null;
  accepts_intentions: boolean;
  max_names: number | null;
  /** Why a Mass takes no intentions, when a rule (not the timetable row itself) closed it. */
  closed_reason_ta?: string | null;
  closed_reason_en?: string | null;
  /** 'slot', or 'rule:<id>'. */
  closed_by?: string | null;
}

/** A Mass on the parish calendar for anyone with calendar.read: time and name, no booking figures. */
export interface CalendarMassTime {
  date: string;
  time: string;
  slot_id: string | null;
  exception_id: string | null;
  substation_id: string | null;
  name_ta: string;
  name_en: string | null;
  row_type?: 'mass' | 'service';
}

export interface CalendarMass extends MassOccurrence {
  booked_names: number;
  /** Names in fresh unpaid app bookings: not yet counted as booked, but holding places. */
  held_names?: number;
  bookings_count: number;
}

export interface BookingName {
  member_id?: string | null;
  name_ta: string;
  name_en?: string | null;
}

export interface Labelled {
  name_ta: string | null;
  name_en: string | null;
}

export type BookingStatus = 'confirmed' | 'offered' | 'cancelled';

export interface IntentionBooking {
  id: string;
  status: BookingStatus;
  source: 'app' | 'office';
  template_id: string | null;
  template: Labelled | null;
  reason_id: string | null;
  reason: Labelled | null;
  sets: number;
  /** Integer paise. */
  amount: number;
  names: BookingName[];
  occurrences: {
    date: string;
    time: string;
    slot_id: string | null;
    exception_id: string | null;
    substation_id: string | null;
    status: string;
  }[];
  payment: {
    status: string;
    method: string | null;
    receipt_number: string | null;
    paid_at: string | null;
  };
  expired: boolean;
  created_at: string | null;
  family_id: string | null;
  requested_by_name_ta: string | null;
  requested_by_phone: string | null;
  cancel_reason: string | null;
  refund_due: boolean;
}

export interface IntentionCalendar {
  days: { date: string; masses: CalendarMass[] }[];
  /** Bookings whose Mass is no longer held (cancelled date, removed slot). */
  affected: IntentionBooking[];
}

export interface IntentionList {
  items: IntentionBooking[];
  total: number;
  page: number;
  limit: number;
}

export interface ReadingSheet {
  mass: MassOccurrence | null;
  groups: {
    reason_ta: string | null;
    reason_en: string | null;
    names: { name_ta: string; name_en: string | null }[];
  }[];
}

export interface Tally {
  bookings: number;
  names: number;
  /** Integer paise. */
  amount: number;
}

export interface IntentionReport {
  totals: Tally;
  by_source: (Tally & { source: string })[];
  by_template: (Tally & Labelled)[];
  by_reason: (Tally & Labelled)[];
  by_day: (Tally & { date: string })[];
  cancelled: { bookings: number; amount: number };
}

// ---------------------------------------------------------------- Mass rules

export type RulePattern =
  | { type: 'weekly'; weekday: number }
  | { type: 'monthly'; weekday: number; week_of_month: number }
  | { type: 'yearly_date'; month: number; day: number }
  | { type: 'yearly_nth'; month: number; weekday: number; week_of_month: number }
  | { type: 'once'; date: string };

export interface RuleSelector {
  church_scope: 'all' | 'one';
  /** For church_scope 'one': null is the main church. */
  substation_id?: string | null;
  /** The nth Mass of the day at one church. */
  mass_ordinal?: number | null;
  slot_id?: string | null;
  /** One extra Mass (an exception row), for a one-day rule on it. */
  exception_id?: string | null;
}

export interface MassRule {
  _id: string;
  kind: 'intentions' | 'change';
  selector: RuleSelector;
  pattern: RulePattern;
  starts_on?: string | null;
  ends_on?: string | null;
  accepts_intentions: boolean;
  reason_ta: string;
  reason_en?: string | null;
  change?: { drop_only?: boolean; time?: string | null; name_ta?: string | null; replaces?: RuleSelector | null } | null;
  calendar_entry_id?: string | null;
  is_active: boolean;
  /** A sentence for the rules list, from the server. */
  summary: { ta: string; en: string };
}

/** One answer to "what about the Mass this clashes with?". */
export interface ClashChoice {
  date: string;
  slot_id?: string;
  exception_id?: string;
  action: 'cancel' | 'move' | 'keep';
  /** For a cancel: also drop that Mass on the new rule's pattern. */
  repeats?: boolean;
  move_to?: { time: string; substation_id?: string | null };
}

export interface RulePreview {
  dates: string[];
  /** `booked` = live bookings on that clashing Mass. */
  clashes: { date: string; mass: MassOccurrence; booked?: number }[];
  replaced_conflict?: { rule_id: string };
}
