import { redirect } from "next/navigation";
import { getSession } from "@/src/session/session";
import { SessionProvider } from "@/src/session/SessionProvider";
import { getParishNameAction, listParishesAction } from "@/src/actions/parishes.actions";
import AppShell from "@/components/layout/AppShell";
import { StaffRealtimeProvider } from "@/components/notifications/StaffRealtimeProvider";
import ToastRegion from "@/components/notifications/ToastRegion";
import type { Parish } from "@/src/types";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSession();

  // proxy.ts handles the no-cookie case; this catches a cookie whose token the
  // backend rejects, which would otherwise render an empty shell. It goes to
  // /logout rather than /login so the bad cookie is actually cleared —
  // /login would bounce straight back here and loop.
  if (!user) redirect("/logout");

  const parishName = user.parish_id
    ? await getParishNameAction(user.parish_id)
    : null;

  // Only a super admin switches parishes, so only they need the list.
  let parishes: Parish[] = [];
  if (user.account_type === "super_admin") {
    const res = await listParishesAction();
    parishes = (res.data ?? []) as Parish[];
  }

  return (
    <SessionProvider user={user}>
      {/* Keyed on the parish: switching replaces the cookie, and the socket must
          reconnect with a ticket for the new one. No parish, no socket. */}
      <StaffRealtimeProvider
        key={user.parish_id ?? "none"}
        socketUrl={user.parish_id ? (process.env.SOCKET_URL ?? null) : null}
      >
        <AppShell
          parishName={parishName}
          currentParishId={user.parish_id}
          parishes={parishes}
        >
          {children}
        </AppShell>
        <ToastRegion />
      </StaffRealtimeProvider>
    </SessionProvider>
  );
}
