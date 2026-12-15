"use client";

import StatusPill, { type Tone } from "@/components/ui/StatusPill";
import { isStaffView, type OfficeRequest, type RegisterType, type ServiceKind, type ServiceStatus } from "@/types/office";

/** Used only when the server did not send `status_ta` (the staff row may lack it). */
const STATUS_TA_FALLBACK: Record<ServiceStatus, string> = {
  submitted: "பெறப்பட்டது",
  in_review: "பரிசீலனையில்",
  approved: "அங்கீகரிக்கப்பட்டது",
  ready: "தயார் — அலுவலகத்தில் பெறவும்",
  completed: "நிறைவு",
  rejected: "நிராகரிக்கப்பட்டது",
  cancelled: "ரத்து",
};
export const STATUS_EN: Record<ServiceStatus, string> = {
  submitted: "Submitted", in_review: "In review", approved: "Approved", ready: "Ready",
  completed: "Completed", rejected: "Rejected", cancelled: "Cancelled",
};
const TONE: Record<ServiceStatus, Tone> = {
  submitted: "info", in_review: "warning", approved: "info", ready: "success", completed: "success", rejected: "danger", cancelled: "neutral",
};
export const STATUSES = Object.keys(STATUS_EN) as ServiceStatus[];

/** Forward moves the server's state machine allows; mirrors `status.ts` in the backend. */
export const NEXT_STATUS: Record<ServiceStatus, ServiceStatus[]> = {
  submitted: ["in_review", "rejected", "cancelled"],
  in_review: ["approved", "rejected", "cancelled"],
  approved: ["ready", "rejected", "cancelled"],
  ready: ["completed", "cancelled"],
  completed: [], rejected: [], cancelled: [],
};

export function statusTa(r: { status: ServiceStatus; status_ta?: string | null }) {
  return r.status_ta || STATUS_TA_FALLBACK[r.status] || r.status;
}
export function OfficeStatusPill({ request }: { request: OfficeRequest }) {
  const ta = statusTa(request);
  return <StatusPill label={`${ta} · ${STATUS_EN[request.status] ?? request.status}`} tone={TONE[request.status] ?? "neutral"} />;
}

export const KIND_LABEL: Record<ServiceKind, { ta: string; en: string }> = {
  certificate: { ta: "சான்றிதழ்", en: "Certificate" },
  letter: { ta: "கடிதம்", en: "Letter" },
  meeting: { ta: "சந்திப்பு", en: "Meeting" },
};
export const CERT_TYPE: Record<string, { ta: string; en: string }> = {
  baptism: { ta: "திருமுழுக்கு", en: "Baptism" },
  first_communion: { ta: "முதல் நற்கருணை", en: "First Communion" },
  confirmation: { ta: "உறுதிப்பூசுதல்", en: "Confirmation" },
  marriage: { ta: "திருமணம்", en: "Marriage" },
  death: { ta: "இறப்பு", en: "Death" },
};
export const PURPOSE: Record<string, { ta: string; en: string }> = {
  marriage: { ta: "திருமணம்", en: "Marriage" },
  school: { ta: "பள்ளி", en: "School" },
  job: { ta: "வேலை", en: "Job" },
  visa: { ta: "விசா", en: "Visa" },
  other: { ta: "மற்றவை", en: "Other" },
};
export const LETTER_TYPE: Record<string, { ta: string; en: string }> = {
  school_admission: { ta: "பள்ளி சேர்க்கை", en: "School admission" },
  parish_membership: { ta: "பங்கு உறுப்பினர்", en: "Parish membership" },
  recommendation: { ta: "பரிந்துரை", en: "Recommendation" },
};
export const FEE_STATUS: Record<string, { ta: string; en: string }> = {
  none: { ta: "கட்டணம் இல்லை", en: "No fee" },
  due: { ta: "செலுத்த வேண்டும்", en: "Due" },
  paid: { ta: "செலுத்தப்பட்டது", en: "Paid" },
  waived: { ta: "விலக்கு", en: "Waived" },
};
export const VIA: Record<string, { ta: string; en: string }> = {
  app: { ta: "செயலி", en: "App" },
  office: { ta: "அலுவலகம்", en: "Office" },
  anbiyam_head: { ta: "அன்பிய தலைவர்", en: "Anbiyam head" },
};

export const requestNo = (id: string) => id.slice(-8).toUpperCase();
export { isStaffView };

/** The register a certificate type is copied from. The request says `first_communion`; the register says `communion`. */
export const REGISTER_OF: Record<string, RegisterType> = {
  baptism: "baptism", first_communion: "communion", confirmation: "confirmation", marriage: "marriage", death: "death",
};
export const REGISTER_LABEL: Record<RegisterType, { ta: string; en: string }> = {
  baptism: { ta: "திருமுழுக்கு", en: "Baptism" },
  communion: { ta: "முதல் நற்கருணை", en: "First Communion" },
  confirmation: { ta: "உறுதிப்பூசுதல்", en: "Confirmation" },
  marriage: { ta: "திருமணம்", en: "Marriage" },
  death: { ta: "இறப்பு", en: "Death" },
};

/** The online order's own state (`payment.status`), as the server stores it. */
export const PAYMENT_STATUS: Record<string, { ta: string; en: string }> = {
  pending: { ta: "நிலுவையில்", en: "Pending" },
  paid: { ta: "செலுத்தப்பட்டது", en: "Paid" },
  failed: { ta: "தோல்வி", en: "Failed" },
  cancelled: { ta: "ரத்து", en: "Cancelled" },
};
