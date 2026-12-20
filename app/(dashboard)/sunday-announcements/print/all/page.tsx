"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import AnnouncementsSheet from "@/components/sunday/AnnouncementsSheet";
import BannsSheet from "@/components/sunday/BannsSheet";
import IntentionsSheet from "@/components/sunday/IntentionsSheet";
import PrintFrame from "@/components/sunday/PrintFrame";
import ScheduleSheet from "@/components/sunday/ScheduleSheet";
import { addDays } from "@/components/sunday/format";
import { useChurches } from "@/hooks/useChurches";
import { useParish } from "@/hooks/useParishes";
import { useAnnouncementsDoc, useBannsDoc, useIntentionsDoc, usePack, useSchedule } from "@/hooks/useSundayPack";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";

/** The finalised documents, one after another, each starting a new page; drafts are named, not printed. */
function View() {
  const { user, can } = useSession();
  const sunday = useSearchParams().get("sunday") ?? "";
  const on = sunday || undefined;
  const parish = useParish(user?.parish_id ?? "").data?.data;
  const parishTa = parish?.name_ta || parish?.name || "";
  const docs = usePack(on).data?.data?.docs;
  const state = docs?.intentions;
  const final = (d: "schedule" | "banns" | "intentions" | "announcements") => docs?.[d]?.status === "final";
  const drafts = (["schedule", "banns", "intentions", "announcements"] as const).filter((d) => docs && !final(d));
  const DRAFT_TA = { schedule: "திருப்பலி அட்டவணை", banns: "திருமண அறிக்கைகள்", intentions: "இறந்தோர் நினைவு", announcements: "அறிவிப்புகள்" };
  const schedule = useSchedule(on).data;
  const banns = useBannsDoc(on).data;
  const intentions = useIntentionsDoc(can(P.liturgy.manage) && state ? sunday : undefined, {
    from: state?.from ?? sunday, to: state?.to ?? (sunday ? addDays(sunday, 7) : undefined), departed_only: state?.departed_only ?? false,
  }).data;
  const announcements = useAnnouncementsDoc(on).data;
  const churches = useChurches().data?.data ?? [];
  const ready = Boolean(docs && drafts.length < 4);
  return (
    <PrintFrame title="ஞாயிறு ஆவணங்கள் / Sunday documents" sunday={sunday} ready={ready}>
      {drafts.length > 0 && (
        <p className="no-print text-sm px-3 py-2 rounded-lg mb-4" style={{ backgroundColor: "var(--warning-container)", color: "var(--on-warning-container)" }}>
          இறுதி செய்யப்படாதவை அச்சிடப்படாது: {drafts.map((d) => DRAFT_TA[d]).join(", ")} / Not finalised, so not printed: {drafts.join(", ")}
        </p>
      )}
      <div className="force-light sheet-wrap space-y-6">
        {final("schedule") && schedule?.success && schedule.data && (
          <div className="page-break"><ScheduleSheet schedule={schedule.data} parishTa={parishTa} priestTa={parish?.settings?.parish_priest_name_ta ?? null} /></div>
        )}
        {final("banns") && banns?.success && banns.data && banns.data.couples.length > 0 && <div className="page-break"><BannsSheet doc={banns.data} /></div>}
        {final("intentions") && intentions?.success && intentions.data && intentions.data.days.length > 0 && (
          <div className="page-break"><IntentionsSheet doc={intentions.data} churches={churches} parishTa={parishTa} /></div>
        )}
        {final("announcements") && announcements?.success && announcements.data && <AnnouncementsSheet doc={announcements.data} />}
      </div>
    </PrintFrame>
  );
}

export default function PrintAllPage() {
  return <Suspense fallback={null}><View /></Suspense>;
}
