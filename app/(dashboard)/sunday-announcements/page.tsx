"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { todayIST } from "@/lib/utils";
import PageShell from "@/components/ui/PageShell";
import EmptyState from "@/components/ui/EmptyState";
import { DateInput } from "@/components/ui/Field";
import Bi from "@/components/liturgy/Bi";
import { FormError } from "@/components/liturgy/shared";
import DocStatus from "@/components/sunday/DocStatus";
import BannsSheet from "@/components/sunday/BannsSheet";
import IntentionsDoc from "@/components/sunday/IntentionsDoc";
import ScheduleEditor from "@/components/sunday/ScheduleEditor";
import { isSunday } from "@/components/sunday/format";
import { useBannsDoc, usePack, useSchedule } from "@/hooks/useSundayPack";
import { useParish } from "@/hooks/useParishes";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import type { PackDoc } from "@/src/types/sunday";

/** The coming Sunday (today, if it is one) by the parish's clock, not the browser's. */
function comingSunday(): string {
  const d = new Date(`${todayIST()}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + ((7 - d.getUTCDay()) % 7));
  return d.toISOString().slice(0, 10);
}

const TABS: { key: PackDoc; ta: string; en: string }[] = [
  { key: "schedule", ta: "திருப்பலி அட்டவணை", en: "Mass schedule" },
  { key: "banns", ta: "திருமண அறிக்கைகள்", en: "Banns" },
  { key: "intentions", ta: "இறந்தோர் நினைவு", en: "Death remembrance" },
  { key: "announcements", ta: "அறிவிப்புகள்", en: "Announcements" },
];

function SundayDocuments() {
  const { can, user } = useSession();
  const router = useRouter();
  const params = useSearchParams();
  const sunday = params.get("sunday") ?? comingSunday();
  const tab = (params.get("tab") as PackDoc) || "schedule";
  const [typed, setTyped] = useState<string | null>(null);
  const valid = isSunday(sunday);
  const pack = usePack(valid ? sunday : undefined);
  const schedule = useSchedule(valid && tab === "schedule" ? sunday : undefined);
  const banns = useBannsDoc(valid && tab === "banns" ? sunday : undefined);
  const parish = useParish(user?.parish_id ?? "").data?.data;
  const parishTa = parish?.name_ta || parish?.name || "";
  const docs = pack.data?.success ? pack.data.data?.docs : undefined;
  const canIntentions = can(P.calendar.manage) && can(P.liturgy.manage);

  const go = (next: { sunday?: string; tab?: PackDoc }) => {
    const q = new URLSearchParams({ sunday: next.sunday ?? sunday, tab: next.tab ?? tab });
    router.replace(`/sunday-announcements?${q}`);
  };
  const printHref = (doc: PackDoc) => `/sunday-announcements/print/${doc}?sunday=${sunday}`;
  const shown = typed ?? sunday;

  return (
    <PageShell title="ஞாயிறு ஆவணங்கள் / Sunday documents">
      <div className="space-y-4 max-w-5xl">
        <div className="bg-white rounded-xl border p-4 flex flex-wrap items-end gap-3" style={{ borderColor: "#e2e8f0" }}>
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500"><Bi ta="ஞாயிறு" en="Sunday" /></span>
            <DateInput value={shown} onValueChange={(v) => { setTyped(v); if (isSunday(v)) { setTyped(null); go({ sunday: v }); } }} className="mt-1 block px-3 py-2 rounded-lg border text-sm" style={{ borderColor: "#dce3e9" }} />
          </label>
          <p className="text-xs text-slate-500">ஞாயிறு முதல் அடுத்த ஞாயிறு வரை / Covers this Sunday through the next Sunday</p>
        </div>
        {shown && !isSunday(shown) && <FormError message="இது ஞாயிற்றுக்கிழமை அல்ல / That date is not a Sunday" />}

        <nav className="flex flex-wrap gap-1 border-b" style={{ borderColor: "#e2e8f0" }}>
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => go({ tab: t.key })}
              className="px-4 py-2 text-sm font-semibold rounded-t-lg"
              style={tab === t.key ? { backgroundColor: "#0D5C63", color: "#fff" } : { color: "#0D5C63" }}
            >
              <Bi ta={t.ta} en={t.en} />
              {docs?.[t.key]?.status === "final" && <span className="ml-1">✓</span>}
            </button>
          ))}
        </nav>

        {valid && tab === "schedule" && (
          <>
            <DocStatus sunday={sunday} doc="schedule" state={docs?.schedule} printHref={printHref("schedule")} />
            {schedule.isLoading && <p className="text-sm text-slate-500">ஏற்றுகிறது… / Loading…</p>}
            {schedule.data && !schedule.data.success && <FormError message={schedule.data.message} />}
            {schedule.data?.success && schedule.data.data && (
              <ScheduleEditor days={schedule.data.data.days} locked={docs?.schedule?.status === "final"} />
            )}
          </>
        )}
        {valid && tab === "intentions" && (
          canIntentions ? (
            <>
              <DocStatus sunday={sunday} doc="intentions" state={docs?.intentions} printHref={printHref("intentions")} />
              <IntentionsDoc sunday={sunday} state={docs?.intentions} parishTa={parishTa} />
            </>
          ) : (
            <EmptyState icon="lock" title="அனுமதி இல்லை / You do not have permission" description="திருப்பலி கருத்து அனுமதி தேவை. / Needs the Mass intentions permission." />
          )
        )}
        {valid && tab === "banns" && (
          <>
            <DocStatus sunday={sunday} doc="banns" state={docs?.banns} printHref={printHref("banns")} />
            <p className="no-print text-xs text-slate-500 mb-2">
              திருமண அறிவிப்புகளைப் பங்கு நாட்காட்டியில் சேர்க்கவும் / Add or edit banns on the parish calendar; this lists the readings from this Sunday to Saturday.
            </p>
            {banns.data && !banns.data.success && <FormError message={banns.data.message} />}
            {banns.data?.success && banns.data.data && <BannsSheet doc={banns.data.data} />}
          </>
        )}
        {valid && tab === "announcements" && (
          <p className="text-sm text-slate-500">விரைவில் / Coming next.</p>
        )}
      </div>
    </PageShell>
  );
}

export default function SundayDocumentsPage() {
  const { can } = useSession();
  if (!can(P.calendar.manage)) {
    return (
      <PageShell title="ஞாயிறு ஆவணங்கள் / Sunday documents">
        <div className="bg-white rounded-xl border" style={{ borderColor: "#e2e8f0" }}>
          <EmptyState icon="lock" title="அனுமதி இல்லை / You do not have permission" description="இந்தப் பக்கத்தைப் பார்க்க அனுமதி இல்லை. / You are not allowed to view this page." />
        </div>
      </PageShell>
    );
  }
  return <Suspense fallback={null}><SundayDocuments /></Suspense>;
}
