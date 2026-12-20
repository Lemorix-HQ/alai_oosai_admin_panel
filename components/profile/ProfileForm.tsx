"use client";

import { useFormik } from "formik";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateUserNameAction } from "@/src/actions/users.actions";
import TamilInput from "@/components/ui/TamilInput";
import AvatarUpload from "@/components/ui/AvatarUpload";
import LanguageToggle from "@/components/ui/LanguageToggle";
import { LangBadge } from "@/components/ui/Field";
import { uploadStaffPhotoAction } from "@/actions/upload.actions";

interface ProfileFormProps {
  userId: string;
  initialName: string;
  phone: string;
  /** The sign-in address. Read-only: changing it is a credential change, and
   *  there is no route for it — PATCH /users/:id takes a name and nothing
   *  else, and inviteStaff refuses to re-point an address that is already set. */
  email: string | null;
  /** Role names if any, otherwise the account type. See src/lib/labels.ts */
  roleLabel: string;
  parishName?: string | null;
  /** The account's own picture, from /auth/me. */
  initialPhoto?: string | null;
}

export default function ProfileForm({ userId, initialName, phone, email, roleLabel, parishName, initialPhoto }: ProfileFormProps) {
  const router = useRouter();
  const [photo, setPhoto] = useState<string | undefined>(initialPhoto ?? undefined);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  // The display name is one field in either language, so the form toggles.
  const [tamilMode, setTamilMode] = useState(true);

  const formik = useFormik({
    initialValues: { name: initialName },
    validate: (values) => {
      const errors: Record<string, string> = {};
      if (!values.name.trim()) errors.name = "Name is required";
      return errors;
    },
    onSubmit: async (values, { setSubmitting }) => {
      setApiError(null);
      setSuccessMsg(null);
      try {
        const res = await updateUserNameAction(userId, values.name);
        if (res.success) {
          setSuccessMsg("Profile updated successfully.");
        } else {
          setApiError(res.message || "Failed to update profile.");
        }
      } catch {
        setApiError("Network error. Please try again.");
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <form className="space-y-6" onSubmit={formik.handleSubmit}>
      <LanguageToggle tamilMode={tamilMode} onToggle={() => setTamilMode(!tamilMode)} />

      {successMsg && (
        <div
          className="p-3 rounded-lg text-sm font-medium"
          style={{ backgroundColor: "color-mix(in srgb, var(--success) 10%, transparent)", color: "var(--success)" }}
        >
          {successMsg}
        </div>
      )}
      {apiError && (
        <div
          className="p-3 rounded-lg text-sm font-medium"
          style={{ backgroundColor: "color-mix(in srgb, var(--error) 10%, transparent)", color: "var(--error)" }}
        >
          {apiError}
        </div>
      )}

      <AvatarUpload
        name={formik.values.name || initialName}
        value={photo}
        size={96}
        upload={uploadStaffPhotoAction}
        cropTitle="Crop profile photo"
        onChange={(url) => {
          // This route saves on upload — it writes BaseUser.photo for the
          // signed-in account itself — so there is nothing to submit, but the
          // header reads the session and needs re-reading to catch up.
          setPhoto(url);
          setSuccessMsg("Photo updated.");
          router.refresh();
        }}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--on-surface-variant)" }}>
            Display Name
          {" "}<LangBadge lang={tamilMode ? "tamil" : "english"} /></label>
          <TamilInput
            tamilMode={tamilMode}
            className="w-full px-4 py-3 rounded-lg border font-medium outline-none transition-all"
            style={{
              borderColor: formik.touched.name && formik.errors.name ? "var(--error)" : "var(--outline-variant)",
              color: "var(--on-surface)",
            }}
            name="name"
            type="text"
            value={formik.values.name}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
          />
          {formik.touched.name && formik.errors.name && (
            <p className="text-xs" style={{ color: "var(--error)" }}>{formik.errors.name}</p>
          )}
        </div>
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--on-surface-variant)" }}>
            Phone Number
          </label>
          <div className="relative">
            <input
              className="w-full px-4 py-3 rounded-lg border cursor-not-allowed font-medium pl-10 outline-none"
              style={{
                borderColor: "var(--outline-variant)",
                backgroundColor: "var(--surface-container-low)",
                color: "var(--on-surface-variant)",
              }}
              readOnly
              type="text"
              value={phone}
            />
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-sm">
              lock
            </span>
          </div>
        </div>
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--on-surface-variant)" }}>
            Email
          </label>
          <div className="relative">
            <input
              className="w-full px-4 py-3 rounded-lg border cursor-not-allowed font-medium pl-10 outline-none"
              style={{
                borderColor: "var(--outline-variant)",
                backgroundColor: "var(--surface-container-low)",
                color: "var(--on-surface-variant)",
              }}
              readOnly
              type="text"
              value={email ?? "Not set"}
            />
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-sm">
              lock
            </span>
          </div>
          {!email && (
            <p className="text-xs" style={{ color: "var(--on-surface-variant)" }}>
              This account signs in by phone. Ask a super admin to add an address.
            </p>
          )}
        </div>
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--on-surface-variant)" }}>
            Role
          </label>
          <div className="relative">
            <input
              className="w-full px-4 py-3 rounded-lg border cursor-not-allowed font-medium pl-10 outline-none"
              style={{
                borderColor: "var(--outline-variant)",
                backgroundColor: "var(--surface-container-low)",
                color: "var(--on-surface-variant)",
              }}
              readOnly
              type="text"
              value={roleLabel}
            />
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-sm">
              lock
            </span>
          </div>
        </div>
        {parishName && (
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--on-surface-variant)" }}>
              Parish
            </label>
            <div className="relative">
              <input
                className="w-full px-4 py-3 rounded-lg border cursor-not-allowed font-medium pl-10 outline-none"
                style={{
                  borderColor: "var(--outline-variant)",
                  backgroundColor: "var(--surface-container-low)",
                  color: "var(--on-surface-variant)",
                }}
                readOnly
                type="text"
                value={parishName}
              />
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-sm">
                location_on
              </span>
            </div>
          </div>
        )}
      </div>
      <div className="pt-4 flex justify-end">
        <button
          className="font-bold px-8 py-3 rounded-lg shadow-md hover:brightness-95 transition-all flex items-center space-x-2 disabled:opacity-60"
          style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
          type="submit"
          disabled={formik.isSubmitting}
        >
          {formik.isSubmitting ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></span>
              Saving...
            </span>
          ) : (
            <>
              <span>Save Changes</span>
              <span className="material-symbols-outlined">check_circle</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
