"use client";

import { useState } from "react";
import PageShell from "@/components/ui/PageShell";
import EmptyState from "@/components/ui/EmptyState";
import Bi from "@/components/liturgy/Bi";
import SlotTable from "@/components/liturgy/SlotTable";
import ExceptionList from "@/components/liturgy/ExceptionList";
import ReasonTable from "@/components/liturgy/ReasonTable";
import RuleTable from "@/components/liturgy/RuleTable";
import TemplateTable from "@/components/liturgy/TemplateTable";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";

const TABS = [
  { key: "timetable", ta: "திருப்பலி நேர அட்டவணை", en: "Mass timetable" },
  { key: "rules", ta: "விதிகள்", en: "Rules" },
  { key: "reasons", ta: "கருத்து வகைகள்", en: "Reasons" },
  { key: "templates", ta: "கட்டண வார்ப்புருக்கள்", en: "Templates" },
] as const;

export default function MassIntentionSettingsPage() {
  const { can } = useSession();
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("timetable");

  // The config GETs need `manage` as well as `configure`, so both are required.
  if (!can(P.liturgy.manage) || !can(P.liturgy.configure)) {
    return (
      <PageShell title="திருப்பலி அமைப்புகள் / Mass settings">
        <div className="bg-surface-container-lowest rounded-xl border" style={{ borderColor: "var(--outline-variant)" }}>
          <EmptyState icon="lock" title="அனுமதி இல்லை / You do not have permission" description="இந்தப் பக்கத்தைப் பார்க்க அனுமதி இல்லை. / You are not allowed to view this page." />
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell title="திருப்பலி அமைப்புகள் / Mass settings" subtitle="நேரசூசி, கருத்து வகைகள், விலைகள் / Timetable, reasons and prices for Mass intentions">
      <div role="tablist" className="flex gap-1 border-b mb-5 overflow-x-auto" style={{ borderColor: "var(--outline-variant)" }}>
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className="px-4 py-2.5 text-sm font-bold whitespace-nowrap border-b-2 -mb-px"
            style={tab === t.key ? { borderColor: "var(--warning)", color: "var(--primary)" } : { borderColor: "transparent", color: "var(--on-surface-variant)" }}
          >
            <Bi ta={t.ta} en={t.en} />
          </button>
        ))}
      </div>
      {tab === "timetable" && (
        <div className="space-y-6">
          <SlotTable />
          <ExceptionList />
        </div>
      )}
      {tab === "rules" && <RuleTable />}
      {tab === "reasons" && <ReasonTable />}
      {tab === "templates" && <TemplateTable />}
    </PageShell>
  );
}
