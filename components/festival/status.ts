import type { Tone } from "@/components/ui/StatusPill";
import type { FestivalStatus } from "@/src/types/festival";

export const STATUS_LABEL: Record<FestivalStatus, { ta: string; en: string; tone: Tone }> = {
  draft: { ta: "வரைவு", en: "Draft", tone: "warning" },
  confirmed: { ta: "உறுதி", en: "Confirmed", tone: "success" },
  held: { ta: "நடைபெற்றது", en: "Held", tone: "neutral" },
  cancelled: { ta: "ரத்து", en: "Cancelled", tone: "danger" },
};
