import type { Tone } from "@/components/ui/StatusPill";
import type { GatheringStatus, GatheringVerification } from "@/src/types";

/** How each gathering status reads and is coloured — one map for every screen. */
export const GATHERING_STATUS: Record<GatheringStatus, { label: string; tone: Tone }> = {
  held: { label: "Held", tone: "success" },
  missed: { label: "Missed", tone: "danger" },
  due: { label: "Due", tone: "warning" },
  upcoming: { label: "Upcoming", tone: "info" },
  cancelled: { label: "Cancelled", tone: "neutral" },
  unscheduled: { label: "Unscheduled", tone: "neutral" },
};

/** The checking state of a recorded month. `verified` is the ordinary case and is not badged. */
export const GATHERING_VERIFICATION: Record<GatheringVerification, { label: string; tone: Tone }> = {
  verified: { label: "Verified", tone: "success" },
  pending: { label: "Awaiting verification", tone: "warning" },
  sent_back: { label: "Sent back", tone: "danger" },
};
