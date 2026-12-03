import type { Tone } from "@/components/ui/StatusPill";
import type { GatheringStatus } from "@/src/types";

/** How each gathering status reads and is coloured — one map for every screen. */
export const GATHERING_STATUS: Record<GatheringStatus, { label: string; tone: Tone }> = {
  held: { label: "Held", tone: "success" },
  missed: { label: "Missed", tone: "danger" },
  due: { label: "Due", tone: "warning" },
  upcoming: { label: "Upcoming", tone: "info" },
  cancelled: { label: "Cancelled", tone: "neutral" },
  unscheduled: { label: "Unscheduled", tone: "neutral" },
};
