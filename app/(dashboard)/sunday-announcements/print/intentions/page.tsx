"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { FormError } from "@/components/liturgy/shared";
import IntentionsSheet from "@/components/sunday/IntentionsSheet";
import PrintFrame from "@/components/sunday/PrintFrame";
import { addDays } from "@/components/sunday/format";
import { useChurches } from "@/hooks/useChurches";
import { useParish } from "@/hooks/useParishes";
import { useIntentionsDoc, usePack } from "@/hooks/useSundayPack";
import { useSession } from "@/src/session/SessionProvider";

function View() {
  const { user } = useSession();
  const sunday = useSearchParams().get("sunday") ?? "";
  const state = usePack(sunday || undefined).data?.data?.docs?.intentions;
  const q = useIntentionsDoc(state ? sunday : undefined, {
    from: state?.from ?? sunday, to: state?.to ?? (sunday ? addDays(sunday, 7) : undefined), departed_only: state?.departed_only ?? false,
  });
  const churches = useChurches().data?.data ?? [];
  const parish = useParish(user?.parish_id ?? "").data?.data;
  const data = q.data?.success ? q.data.data : null;
  return (
    <PrintFrame title="இறந்தோர் நினைவு / Death remembrance" sunday={sunday} ready={!!data}>
      {q.data && !q.data.success && <FormError message={q.data.message} />}
      {data && <IntentionsSheet doc={data} churches={churches} parishTa={parish?.name_ta || parish?.name || ""} />}
    </PrintFrame>
  );
}

export default function PrintIntentionsPage() {
  return <Suspense fallback={null}><View /></Suspense>;
}
