/** A church the Sunday documents name: the parish church (`id: null`) or a substation, chapel or shrine. */
export type ChurchKind = 'parish' | 'substation' | 'chapel' | 'shrine';

export interface Church {
  id: string | null;
  kind: ChurchKind;
  name_ta: string;
  short_name_ta: string | null;
  feast_ta: string | null;
  /** mm-dd */
  feast_date: string | null;
  own_announcements: boolean;
  sort_order: number;
  status: 'active' | 'inactive';
}

/** The church fields a substation carries beyond the Structure page's own. */
export interface ChurchPayload {
  name: string;
  code: string;
  name_ta?: string;
  kind?: Exclude<ChurchKind, 'parish'>;
  /** null clears it. */
  short_name_ta?: string | null;
  feast_ta?: string | null;
  feast_date?: string | null;
  own_announcements?: boolean;
  sort_order?: number;
  status?: 'active' | 'inactive';
}
