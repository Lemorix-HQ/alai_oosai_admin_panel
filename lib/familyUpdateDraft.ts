import type { MemberDraft } from "@/components/self-service/HouseholdMemberFields";

/**
 * The public family-update form's draft, kept in the browser's localStorage so a
 * household that stops half way (a phone call, a dead battery, a closed tab)
 * finds its typing again on the next sitting.
 *
 * Keyed by parish code + family code — never by the access code or the sitting
 * token, so a new code issued for the same family still finds the draft. Only
 * what the household typed is stored; the record it is compared with is always
 * the fresh snapshot from the server. Cleared on a successful submit, and dropped after 3 days.
 */

const PREFIX = "family-update-draft:v1:";

/** A draft older than this is dropped on the next open (3 days). */
export const DRAFT_TTL_MS = 3 * 24 * 60 * 60 * 1000;

export interface StoredPerson {
  draft: MemberDraft;
  open: boolean;
}

export interface FamilyDraft {
  saved_at: string;
  /** What the household was shown when it began typing. */
  based_on: { family_updated_at: string | null; members_updated_at: string | null };
  phone: string;
  people: Record<string, StoredPerson>;
  additions: MemberDraft[];
  submitterName: string;
  submitterRelationship: string;
  note: string;
}

const keyFor = (parishCode: string, familyCode: string) =>
  `${PREFIX}${parishCode.trim().toUpperCase()}:${familyCode.trim().toUpperCase()}`;

/** Storage can be missing (private mode), full or blocked; the form must work without it. */
function store(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function loadDraft(parishCode: string, familyCode: string): FamilyDraft | null {
  try {
    const raw = store()?.getItem(keyFor(parishCode, familyCode));
    if (!raw) return null;
    const d = JSON.parse(raw) as FamilyDraft;
    if (!d || typeof d !== "object" || !d.people || !Array.isArray(d.additions)) return null;
    const age = Date.now() - new Date(d.saved_at).getTime();
    if (!Number.isFinite(age) || age > DRAFT_TTL_MS) {
      clearDraft(parishCode, familyCode);
      return null;
    }
    return d;
  } catch {
    return null;
  }
}

export function saveDraft(parishCode: string, familyCode: string, draft: FamilyDraft): void {
  try {
    store()?.setItem(keyFor(parishCode, familyCode), JSON.stringify(draft));
  } catch {
    // Quota or blocked storage: the draft is a convenience, never an error.
  }
}

export function clearDraft(parishCode: string, familyCode: string): void {
  try {
    store()?.removeItem(keyFor(parishCode, familyCode));
  } catch {
    // Nothing to do.
  }
}
