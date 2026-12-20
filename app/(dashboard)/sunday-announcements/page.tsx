"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { todayIST } from "@/lib/utils";
import PageShell from "@/components/ui/PageShell";
import EmptyState from "@/components/ui/EmptyState";
import { DateInput } from "@/components/ui/Field";
import Bi from "@/components/liturgy/Bi";
import { FormError } from "@/components/liturgy/shared";
import DocStatus from "@/components/sunday/DocStatus";
import AnnouncementsSheet from "@/components/sunday/AnnouncementsSheet";
import BannsSheet from "@/components/sunday/BannsSheet";
import NoticeEditor from "@/components/sunday/NoticeEditor";
import WeekHistory from "@/components/sunday/WeekHistory";
import IntentionsDoc from "@/components/sunday/IntentionsDoc";
import ScheduleEditor from "@/components/sunday/ScheduleEditor";
import { isSunday } from "@/components/sunday/format";
import { useAnnouncementsDoc, useBannsDoc, usePack, usePublishDoc, useSchedule } from "@/hooks/useSundayPack";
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
  const announcements = useAnnouncementsDoc(valid && tab === "announcements" ? sunday : undefined);
  const publish = usePublishDoc(sunday);
  const [published, setPublished] = useState<string | null>(null);
  const doPublish = async (doc: "schedule" | "announcements") => {
    setPublished(null);
    const res = await publish.mutateAsync(doc);
    setPublished(res.success
      ? (res.data?.republished ? "செயலியில் புதுப்பிக்கப்பட்டது / Updated in the app" : "செயலியில் வெளியிடப்பட்டது / Published to the app")
      : res.message || "வெளியிட இயலவில்லை / Could not publish");
  };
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
        <div className="bg-surface-container-lowest rounded-xl border p-4 flex flex-wrap items-end gap-3" style={{ borderColor: "var(--outline-variant)" }}>
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant"><Bi ta="ஞாயிறு" en="Sunday" /></span>
            <DateInput value={shown} onValueChange={(v) => { setTyped(v); if (isSunday(v)) { setTyped(null); go({ sunday: v }); } }} className="mt-1 block px-3 py-2 rounded-lg border text-sm" style={{ borderColor: "var(--outline-variant)" }} />
          </label>
          <p className="text-xs text-on-surface-variant">ஞாயிறு முதல் அடுத்த ஞாயிறு வரை / Covers this Sunday through the next Sunday</p>
          <div className="flex-1" />
          {valid && (
            <Link href={`/sunday-announcements/print/all?sunday=${sunday}`} className="px-4 py-2 rounded-lg text-sm font-bold border" style={{ borderColor: "var(--primary)", color: "var(--primary)" }}>
              <Bi ta="அனைத்தையும் அச்சிடு" en="Print all" />
            </Link>
          )}
        </div>
        {shown && !isSunday(shown) && <FormError message="இது ஞாயிற்றுக்கிழமை அல்ல / That date is not a Sunday" />}

        <nav className="flex flex-wrap gap-1 border-b" style={{ borderColor: "var(--outline-variant)" }}>
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => go({ tab: t.key })}
              className="px-4 py-2 text-sm font-semibold rounded-t-lg"
              style={tab === t.key ? { backgroundColor: "var(--primary)", color: "var(--on-primary)" } : { color: "var(--primary)" }}
            >
              <Bi ta={t.ta} en={t.en} />
              {docs?.[t.key]?.status === "final" && <span className="ml-1">✓</span>}
            </button>
          ))}
        </nav>

        {published && <p role="status" className="text-sm px-3 py-2 rounded-lg" style={{ backgroundColor: "var(--success-container)", color: "var(--on-success-container)" }}>{published}</p>}
        {valid && tab === "schedule" && (
          <>
            <DocStatus sunday={sunday} doc="schedule" state={docs?.schedule} printHref={printHref("schedule")} onPublish={() => doPublish("schedule")} publishing={publish.isPending} />
            {schedule.isLoading && <p className="text-sm text-on-surface-variant">ஏற்றுகிறது… / Loading…</p>}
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
            <p className="no-print text-xs text-on-surface-variant mb-2">
              திருமண அறிவிப்புகளைப் பங்கு நாட்காட்டியில் சேர்க்கவும் / Add or edit banns on the parish calendar; this lists the readings from this Sunday to Saturday.
            </p>
            {banns.data && !banns.data.success && <FormError message={banns.data.message} />}
            {banns.data?.success && banns.data.data && <BannsSheet doc={banns.data.data} />}
          </>
        )}
        {valid && tab === "announcements" && (
          <>
            <DocStatus sunday={sunday} doc="announcements" state={docs?.announcements} printHref={printHref("announcements")} onPublish={() => doPublish("announcements")} publishing={publish.isPending} />
            <NoticeEditor sunday={sunday} locked={docs?.announcements?.status === "final"} />
            {announcements.data && !announcements.data.success && <FormError message={announcements.data.message} />}
            {announcements.data?.success && announcements.data.data && <AnnouncementsSheet doc={announcements.data.data} />}
          </>
        )}
        {valid && <WeekHistory key={sunday} sunday={sunday} />}
      </div>
    </PageShell>
  );
}

export default function SundayDocumentsPage() {
  const { can } = useSession();
  if (!can(P.calendar.manage)) {
    return (
      <PageShell title="ஞாயிறு ஆவணங்கள் / Sunday documents">
        <div className="bg-surface-container-lowest rounded-xl border" style={{ borderColor: "var(--outline-variant)" }}>
          <EmptyState icon="lock" title="அனுமதி இல்லை / You do not have permission" description="இந்தப் பக்கத்தைப் பார்க்க அனுமதி இல்லை. / You are not allowed to view this page." />
        </div>
      </PageShell>
    );
  }
  return <Suspense fallback={null}><SundayDocuments /></Suspense>;
}
