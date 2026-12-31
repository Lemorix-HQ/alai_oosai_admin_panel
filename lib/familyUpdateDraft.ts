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

// ---------------------------------------------------------------- signed-in marker
//
// A refresh wipes the page's own state, but the sitting token lives on in its
// httpOnly cookie (90 min). This marker only tells the page "a sitting was
// opened here for this family, until this time" so it can ask the API for the
// household again instead of showing the code screen. It holds NO secret —
// not the token, not the access code. The cookie is the proof; if it has
// gone, the household call fails and the marker is dropped.

const SESSION_PREFIX = "family-update-session:v1:";

export interface SessionMarker {
  family_code: string;
  /** ISO time the sitting token stops working. */
  expires_at: string;
}

const sessionKey = (parishCode: string) => `${SESSION_PREFIX}${parishCode.trim().toUpperCase()}`;

export function saveSession(parishCode: string, familyCode: string, expiresInMinutes: number): void {
  try {
    const m: SessionMarker = {
      family_code: familyCode,
      expires_at: new Date(Date.now() + expiresInMinutes * 60_000).toISOString(),
    };
    store()?.setItem(sessionKey(parishCode), JSON.stringify(m));
  } catch {
    // Storage blocked: a refresh simply shows the code screen again.
  }
}

export function loadSession(parishCode: string): SessionMarker | null {
  try {
    const raw = store()?.getItem(sessionKey(parishCode));
    if (!raw) return null;
    const m = JSON.parse(raw) as SessionMarker;
    const left = new Date(m?.expires_at).getTime() - Date.now();
    if (!m?.family_code || !Number.isFinite(left) || left <= 0) {
      clearSession(parishCode);
      return null;
    }
    return m;
  } catch {
    return null;
  }
}

export function clearSession(parishCode: string): void {
  try {
    store()?.removeItem(sessionKey(parishCode));
  } catch {
    // Nothing to do.
  }
}
