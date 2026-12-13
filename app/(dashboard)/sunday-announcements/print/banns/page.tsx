"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { FormError } from "@/components/liturgy/shared";
import BannsSheet from "@/components/sunday/BannsSheet";
import PrintFrame from "@/components/sunday/PrintFrame";
import { useBannsDoc } from "@/hooks/useSundayPack";

function View() {
  const sunday = useSearchParams().get("sunday") ?? "";
  const q = useBannsDoc(sunday || undefined);
  const data = q.data?.success ? q.data.data : null;
  return (
    <PrintFrame title="திருமண அறிக்கைகள் / Banns" sunday={sunday} ready={!!data}>
      {q.data && !q.data.success && <FormError message={q.data.message} />}
      {data && <BannsSheet doc={data} />}
    </PrintFrame>
  );
}

export default function PrintBannsPage() {
  return <Suspense fallback={null}><View /></Suspense>;
}
