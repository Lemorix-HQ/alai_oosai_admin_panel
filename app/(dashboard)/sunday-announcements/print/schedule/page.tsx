"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { FormError } from "@/components/liturgy/shared";
import PrintFrame from "@/components/sunday/PrintFrame";
import ScheduleSheet from "@/components/sunday/ScheduleSheet";
import { useParish } from "@/hooks/useParishes";
import { useSchedule } from "@/hooks/useSundayPack";
import { useSession } from "@/src/session/SessionProvider";

function View() {
  const { user } = useSession();
  const sunday = useSearchParams().get("sunday") ?? "";
  const q = useSchedule(sunday || undefined);
  const parish = useParish(user?.parish_id ?? "").data?.data;
  const data = q.data?.success ? q.data.data : null;
  return (
    <PrintFrame title="வார வழிபாட்டு நிகழ்வுகள் / Mass schedule" sunday={sunday} ready={!!data}>
      {q.data && !q.data.success && <FormError message={q.data.message} />}
      {data && (
        <ScheduleSheet
          schedule={data}
          parishTa={parish?.name_ta || parish?.name || ""}
          priestTa={parish?.settings?.parish_priest_name_ta ?? null}
        />
      )}
    </PrintFrame>
  );
}

export default function PrintSchedulePage() {
  return <Suspense fallback={null}><View /></Suspense>;
}
