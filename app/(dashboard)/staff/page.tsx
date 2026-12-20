"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import Avatar from "@/components/ui/Avatar";
import PageShell from "@/components/ui/PageShell";
import FilterBar from "@/components/ui/FilterBar";
import ResourceTable, { type Column } from "@/components/ui/ResourceTable";
import StatusPill from "@/components/ui/StatusPill";
import SlideOver from "@/components/ui/SlideOver";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { Field, FormActions, Select, TamilTextInput, TextInput } from "@/components/ui/Field";
import LanguageToggle from "@/components/ui/LanguageToggle";
import { PermissionGate } from "@/src/session/PermissionGate";
import { P } from "@/src/session/permissions";
import { useSession } from "@/src/session/SessionProvider";
import { useCreateStaff, useDeleteStaff, useRoles, useStaff } from "@/hooks/useAccess";
import { useParishes } from "@/hooks/useParishes";
import type { ParishWithCounts, Role, RoleAssignment, StaffUser } from "@/src/types";
import { userStatusTone } from "@/src/lib/domain-labels";

function activeRoles(assignments: RoleAssignment[] = []) {
  const names = assignments
    .filter((a) => a.status === "active")
    .map((a) => (typeof a.role_id === "string" ? a.role_id : a.role_id.name));
  return names.length ? names.join(", ") : "No role";
}

function NewStaffForm({ onDone }: { onDone: () => void }) {
  const create = useCreateStaff();
  const { data: rolesRes } = useRoles();
  const { user } = useSession();
  const { data: parishRes } = useParishes();
  const roles = ((rolesRes?.data ?? []) as Role[]).filter(
    (r) => r.status === "active" && r.key !== "super_admin",
  );

  // The account is bound to whichever parish the caller is currently on — the
  // server reads it from the token, and the payload carries no parish at all.
  // For a super admin that is the parish in the header selector, which is
  // invisible from inside this form, so name it rather than let them find out
  // from the list afterwards.
  const parishes = (parishRes?.data ?? []) as ParishWithCounts[];
  const targetParish = user?.parish_id
    ? (parishes.find((p) => p._id === user.parish_id)?.name ?? null)
    : null;

  const [v, setV] = useState({ name: "", phone: "", email: "", role_id: "" });
  const [error, setError] = useState<string | null>(null);
  // One name field, either language — so the form carries the toggle rather
  // than the field deciding for itself.
  const [tamilMode, setTamilMode] = useState(true);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!v.name.trim() || !v.phone.trim() || !v.email.trim()) {
      return setError("Name, phone and email are all required.");
    }

    const res = await create.mutateAsync({
      name: v.name.trim(),
      phone: v.phone.trim(),
      email: v.email.trim(),
      role_ids: v.role_id ? [v.role_id] : [],
    });
    if (!res.success) setError(res.message);
    else onDone();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div
        className="px-3 py-2.5 rounded-lg text-xs font-medium flex items-start gap-2"
        style={
          targetParish
            ? { backgroundColor: "var(--secondary-container)", color: "var(--on-secondary-container)" }
            : { backgroundColor: "var(--warning-container)", color: "var(--on-warning-container)" }
        }
      >
        <span className="material-symbols-outlined text-[16px] leading-none mt-0.5">
          {targetParish ? "location_on" : "warning"}
        </span>
        <span>
          {targetParish ? (
            <>
              This account will belong to <strong>{targetParish}</strong>. A staff
              account belongs to one parish and cannot be moved; to add someone
              elsewhere, change the parish in the header first.
            </>
          ) : (
            <>No parish is selected. Choose one in the header before saving, or the account has nowhere to belong.</>
          )}
        </span>
      </div>
      <LanguageToggle tamilMode={tamilMode} onToggle={() => setTamilMode(!tamilMode)} />
      <Field label="Name" required lang={tamilMode ? "tamil" : "english"}>
        <TamilTextInput
          tamilMode={tamilMode}
          value={v.name}
          onChange={(e) => setV({ ...v, name: e.target.value })}
        />
      </Field>
      <Field label="Phone" required hint="This is the number they log in with. One phone, one person.">
        <TextInput value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} />
      </Field>
      <Field
        label="Email"
        required
        hint="They set their own password from an invitation sent to this address. It is also what they sign in with."
      >
        <TextInput type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} />
      </Field>
      <Field
        label="Role"
        hint="An account with no role can sign in and do nothing. More roles, and narrower scopes, are granted from their page."
      >
        <Select value={v.role_id} onChange={(e) => setV({ ...v, role_id: e.target.value })}>
          <option value="">No role yet</option>
          {roles.map((r) => (
            <option key={r._id} value={r._id}>
              {r.name}
            </option>
          ))}
        </Select>
      </Field>
      <FormActions
        submitting={create.isPending}
        submitLabel="Create account"
        error={error}
        onCancel={onDone}
      />
    </form>
  );
}

function StaffList() {
  const params = useSearchParams();
  const remove = useDeleteStaff();
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const { user } = useSession();
  const isSuperAdmin = user?.account_type === "super_admin";

  // A super admin who sends neither key gets every account type in every
  // parish — parishioners and their own login included — on a page that says
  // it lists the parish's staff. Everyone else is narrowed by the route
  // itself, which pins them to their own parish and to parish_staff.
  const { data, isLoading } = useStaff({
    q: params.get("q") ?? undefined,
    ...(isSuperAdmin
      ? { account_type: "parish_staff", parish_id: params.get("parish_id") ?? undefined }
      : {}),
  });
  const { data: parishRes } = useParishes();

  const staff = (data?.data ?? []) as StaffUser[];
  const parishes = (parishRes?.data ?? []) as ParishWithCounts[];
  const parishName = new Map(parishes.map((p) => [p._id, p.name]));

  const columns: Column<StaffUser>[] = [
    {
      key: "name",
      header: "Name",
      // Your own account is in this list, and you are allowed to see it — but
      // not to change it, and the page you land on has no controls. Saying so
      // on the row is cheaper than letting someone click through and wonder
      // where the buttons went.
      render: (u) => (
        <span className="inline-flex items-center gap-2">
          <Avatar name={u.name} photo={u.photo} size={26} />
          {u.name}
          {u._id === user?.id && (
            <span
              className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider"
              style={{ backgroundColor: "var(--primary-tint)", color: "var(--primary)" }}
            >
              You
            </span>
          )}
        </span>
      ),
    },
    { key: "phone", header: "Phone", render: (u) => u.phone ?? "—" },
    // Only a super admin sees more than one parish here, so for anybody else
    // the column would repeat their own parish on every row.
    ...(isSuperAdmin
      ? ([
          {
            key: "parish",
            header: "Parish",
            render: (u: StaffUser) =>
              u.parish_id ? (parishName.get(u.parish_id) ?? "—") : "—",
          },
        ] as Column<StaffUser>[])
      : []),
    { key: "roles", header: "Roles", render: (u) => activeRoles(u.assignments) },
    {
      key: "created_by_name",
      header: "Added by",
      secondary: true,
      // Read out of the audit trail rather than off the account, so it is blank
      // for anyone seeded or created before the panel existed.
      render: (u) => u.created_by_name ?? "—",
    },
    {
      key: "scope",
      header: "Scope",
      secondary: true,
      render: (u) => {
        const a = (u.assignments ?? []).filter((x) => x.status === "active");
        const narrowed = a.some(
          (x) =>
            x.scope_mandalam_ids?.length ||
            x.scope_anbiyam_ids?.length ||
            // A role that names its own Anbiyams leaves the assignment's lists
            // empty, so reading those alone called the tightest scope on the
            // page parish-wide.
            (typeof x.role_id !== "string" && x.role_id.scope_anbiyam_ids?.length),
        );
        return narrowed ? "Narrowed" : a.length ? "Parish-wide" : "—";
      },
    },
    {
      key: "status",
      header: "Status",
      render: (u) => (
        <StatusPill
          label={u.status.replace("_", " ")}
          tone={userStatusTone(u.status)}
        />
      ),
    },
    {
      key: "actions",
      header: "",
      tableOnly: true,
      render: (u) =>
        u._id === user?.id ? null : (
          <PermissionGate permission={P.access.userManage}>
            <ConfirmDialog
              trigger={
                <button className="text-xs font-bold" style={{ color: "var(--error)" }}>
                  Delete
                </button>
              }
              title={`Delete ${u.name}?`}
              message="Their roles are revoked and they can no longer sign in. Their name stays on the records they made. The phone number and email become free to use again."
              confirmLabel="Delete account"
              requireTyping={u.name}
              onConfirm={async () => {
                setDeleteError(null);
                const res = await remove.mutateAsync(u._id);
                if (!res.success) setDeleteError(res.message);
              }}
            />
          </PermissionGate>
        ),
    },
  ];

  return (
    <>
      <FilterBar
        searchPlaceholder="Search by name or phone…"
        filters={
          isSuperAdmin
            ? [
                {
                  key: "parish_id",
                  label: "Parish",
                  options: parishes.map((p) => ({ value: p._id, label: p.name })),
                },
              ]
            : []
        }
      />
      {deleteError && (
        <p className="mb-3 text-sm font-medium" style={{ color: "var(--error)" }}>
          {deleteError}
        </p>
      )}
      {isLoading ? (
        <p className="text-sm text-on-surface-variant">Loading staff…</p>
      ) : (
        <ResourceTable
          rows={staff}
          columns={columns}
          rowHref={(u) => `/staff/${u._id}`}
          empty={{
            icon: "badge",
            title: "No staff accounts",
            description: "Add the assistants, faculty and Anbiyam heads who will be using this system.",
          }}
        />
      )}
    </>
  );
}

export default function StaffPage() {
  const [open, setOpen] = useState(false);

  return (
    <PageShell
      title="Staff"
      subtitle="Who works in the parish, and what each of them may do."
      action={
        <PermissionGate permission={P.access.userManage}>
          <button
            onClick={() => setOpen(true)}
            className="font-bold py-2.5 px-5 rounded-lg inline-flex items-center gap-2 shadow-sm"
            style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            New staff account
          </button>
        </PermissionGate>
      }
    >
      <Suspense fallback={<p className="text-sm text-on-surface-variant">Loading…</p>}>
        <StaffList />
      </Suspense>

      <SlideOver
        open={open}
        title="New staff account"
        description="An invitation goes to their email address; they choose their own password from it and sign in with the email. The account exists as soon as you save it."
        onClose={() => setOpen(false)}
      >
        <NewStaffForm onDone={() => setOpen(false)} />
      </SlideOver>
    </PageShell>
  );
}
