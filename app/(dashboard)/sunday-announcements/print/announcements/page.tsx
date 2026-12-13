"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { FormError } from "@/components/liturgy/shared";
import AnnouncementsSheet from "@/components/sunday/AnnouncementsSheet";
import PrintFrame from "@/components/sunday/PrintFrame";
import { useAnnouncementsDoc } from "@/hooks/useSundayPack";

function View() {
  const sunday = useSearchParams().get("sunday") ?? "";
  const q = useAnnouncementsDoc(sunday || undefined);
  const data = q.data?.success ? q.data.data : null;
  return (
    <PrintFrame title="ஞாயிறு அறிவிப்புகள் / Announcements" sunday={sunday} ready={!!data}>
      {q.data && !q.data.success && <FormError message={q.data.message} />}
      {data && <AnnouncementsSheet doc={data} />}
    </PrintFrame>
  );
}

export default function PrintAnnouncementsPage() {
  return <Suspense fallback={null}><View /></Suspense>;
}
