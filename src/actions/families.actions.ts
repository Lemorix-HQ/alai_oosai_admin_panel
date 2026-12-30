'use server';

import { deleteRequest, getRequest, patchRequest, postRequest } from '@/services/api';
import type {
  Address,
  Family,
  FamilyDetail,
  FamilyEvent,
  FamilyTransfer,
  Member,
  MemberRelationship,
  Paged,
  PastoralFlag,
  Residence,
} from '@/src/types';

export interface FamilyQuery {
  q?: string;
  anbiyam_id?: string;
  mandalam_id?: string;
  verification_status?: string;
  residence_status?: string;
  members_complete?: string;
  status?: string;
  page?: string;
  limit?: string;
  // Member activity filters — used by /members, ignored by /families.
  school_id?: string;
  college_id?: string;
  occupation_id?: string;
  place_id?: string;
  activity_year?: string;
  is_seeking_job?: string;
  blood_group?: string;
}

export async function listFamiliesAction(query: FamilyQuery = {}) {
  return getRequest<FamilyQuery, Paged<Family>>('/families', query);
}

export async function getFamilyAction(id: string) {
  return getRequest<undefined, FamilyDetail>(`/families/${id}`);
}

export async function getFamilyTimelineAction(id: string) {
  return getRequest<undefined, FamilyEvent[]>(`/families/${id}/timeline`);
}

export interface CreateFamilyPayload {
  anbiyam_id: string;
  /** Omit to take the lowest free serial. */
  serial_in_anbiyam?: number;
  card_year?: number;
  primary_phone?: string;
  address?: Address;
  residence?: Residence;
  pastoral_flags?: PastoralFlag[];
  notes?: string;
  head_name?: string;
  head_name_ta?: string;
  spouse_name?: string;
  spouse_name_ta?: string;
}

export async function createFamilyAction(payload: CreateFamilyPayload) {
  return postRequest<CreateFamilyPayload, Family>('/families', payload);
}

/**
 * Editable fields only.
 *
 * `anbiyam_id` and `serial_in_anbiyam` are deliberately absent: moving a family
 * issues a new family code and is a transfer, not a field edit.
 */
export interface UpdateFamilyPayload {
  primary_phone?: string;
  address?: Address;
  residence?: Residence;
  pastoral_flags?: PastoralFlag[];
  notes?: string;
  card_year?: number;
  head_member_id?: string;
  spouse_member_id?: string;
  members_complete?: boolean;
}

export async function updateFamilyAction(id: string, payload: UpdateFamilyPayload) {
  return patchRequest<UpdateFamilyPayload, Family>(`/families/${id}`, payload);
}

export interface TransferFamilyPayload {
  to_anbiyam_id: string;
  effective_on: string;
  reason?: string;
  assignment_method?: 'vacant_slot' | 'appended';
}

export async function transferFamilyAction(id: string, payload: TransferFamilyPayload) {
  return postRequest<TransferFamilyPayload, { family: Family; transfer: FamilyTransfer }>(
    `/families/${id}/transfer`,
    payload,
  );
}

export interface CloseFamilyPayload {
  status: 'transferred_out' | 'closed' | 'merged';
  reason?: string;
  /** Required when status is 'merged': the family this one became part of. */
  merged_into?: string;
  /** Carry the living members onto that family's card instead of leaving them here. */
  move_members?: boolean;
}

export async function closeFamilyAction(id: string, payload: CloseFamilyPayload) {
  return postRequest<CloseFamilyPayload, Family>(`/families/${id}/close`, payload);
}

// ------------------------------------------------------------------- members

export interface MemberPayload {
  name: string;
  gender: 'male' | 'female';
  relationship_to_head: MemberRelationship;
  name_ta?: string;
  baptismal_name?: string;
  initial?: string;
  date_of_birth?: string;
  dob_is_estimated?: boolean;
  marital_status?: string;
  phone?: string;
  email?: string;
  photo?: string;
  blood_group?: string;
  notes?: string;
  // null removes a block that was previously recorded; undefined leaves it
  // untouched. JSON.stringify drops undefined, which is exactly the
  // difference the server relies on.
  schooling?: MemberActivityPayload | null;
  college?: MemberActivityPayload | null;
  work?: MemberActivityPayload | null;
  job_seeking?: MemberJobSeekingPayload | null;
}

/** The union of the three blocks' writable fields; each sends its own subset. */
export interface MemberActivityPayload {
  school_id?: string;
  college_id?: string;
  occupation_id?: string;
  standard?: string;
  course_year?: number;
  degree?: string;
  place_id?: string;
  as_of_year: number;
}

/** Every field optional, unlike `MemberActivityPayload` above — see `JobSeekingFields`. */
export interface MemberJobSeekingPayload {
  is_seeking_job: boolean;
  tenth?: { school_id?: string; percentage?: number; place_id?: string } | null;
  twelfth?: { school_id?: string; percentage?: number; place_id?: string } | null;
  college?: { college_id?: string; degree?: string; percentage?: number; place_id?: string } | null;
}

export async function addMemberAction(familyId: string, payload: MemberPayload) {
  return postRequest<MemberPayload, Member>(`/families/${familyId}/members`, payload);
}

export async function getMemberAction(id: string) {
  return getRequest<undefined, Member & { family_id: { _id: string; family_code: string } }>(
    `/members/${id}`,
  );
}

export async function listMembersAction(query: FamilyQuery = {}) {
  return getRequest<FamilyQuery, Paged<Member>>('/members', query);
}

export async function updateMemberAction(
  id: string,
  payload: Partial<MemberPayload> & { status?: string },
) {
  return patchRequest<Partial<MemberPayload> & { status?: string }, Member>(
    `/members/${id}`,
    payload,
  );
}

export async function removeMemberAction(id: string) {
  return deleteRequest<{ _id: string }>(`/members/${id}`);
}

// ------------------------------------------------------------------- moves

export interface MoveMemberItem {
  member_id: string;
  relationship_to_head: MemberRelationship;
  marital_status?: Member['marital_status'];
}

/**
 * Where the people go: an existing card, or a new one. A new card's head is
 * someone already in the parish (who moves too, as head — named here only,
 * not again in `members`) or a person not on any card yet.
 */
export type MoveDestination =
  | { family_id: string }
  | {
      new_family: {
        anbiyam_id: string;
        serial_in_anbiyam?: number;
        primary_phone?: string;
        head: { member_id: string } | { person: MemberPayload };
      };
    };

export interface MoveMembersPayload {
  members: MoveMemberItem[];
  to: MoveDestination;
  /** ISO yyyy-mm-dd. */
  effective_on?: string;
  reason?: string;
}

export async function moveMembersAction(payload: MoveMembersPayload) {
  return postRequest<MoveMembersPayload, { family: Family; moved: { _id: string; name?: string }[] }>(
    '/members/move',
    payload,
  );
}

export interface MoveOutPayload {
  to_parish_name: string;
  reason: 'marriage' | 'migration' | 'other';
  /** ISO yyyy-mm-dd. */
  effective_on?: string;
  note?: string;
}

export async function moveMemberOutAction(memberId: string, payload: MoveOutPayload) {
  return postRequest<MoveOutPayload, Member>(`/members/${memberId}/move-out`, payload);
}
