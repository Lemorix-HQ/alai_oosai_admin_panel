"use client";

import { redirect } from "next/navigation";
import ChurchesTab from "@/components/churches/ChurchesTab";
import WordingTab from "@/components/sunday/WordingTab";
import ParishSettingsScreen from "@/components/parishes/ParishSettingsScreen";
import { useSession } from "@/src/session/SessionProvider";

/**
 * The priest's own parish, without making him find its id.
 *
 * The same screen the super admin reaches per parish. The API decides whether
 * this parish is his to configure, so routing here grants nothing.
 */
export default function OwnParishSettingsPage() {
  const { user } = useSession();
  if (!user?.parish_id) redirect("/select-parish");

  return (
    <ParishSettingsScreen parishId={user.parish_id}>
      <section id="churches" className="mt-8 max-w-3xl space-y-2">
        <h2 className="text-lg font-bold" style={{ color: "var(--primary)" }}>ஆலயங்கள் / Churches</h2>
        <p className="text-sm text-on-surface-variant">
          The parish church, its substations, chapels and shrines — named on the Mass schedule, each with its own feast and, if chosen, its own Sunday announcements page.
        </p>
        <ChurchesTab />
      </section>
      <section id="wording" className="mt-8 max-w-3xl space-y-2">
        <h2 className="text-lg font-bold" style={{ color: "var(--primary)" }}>தமிழ் சொற்கள் / Tamil wording</h2>
        <p className="text-sm text-on-surface-variant">
          Every fixed Tamil line the Sunday documents print — Sunday names, banns wording, headings, times — as this parish says it.
        </p>
        <WordingTab />
      </section>
    </ParishSettingsScreen>
  );
}
