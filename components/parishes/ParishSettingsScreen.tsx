"use client";

import { useState } from "react";
import PageShell from "@/components/ui/PageShell";
import { Field, FormActions, FormCard, Select, TextInput } from "@/components/ui/Field";
import { FeastDatePicker } from "@/components/churches/ChurchForm";
import { useParish, useUpdateParishSettings } from "@/hooks/useParishes";
import type { Parish, ParishSettings } from "@/src/types";

/**
 * Money is stored as integer paise everywhere in this system. The form works in
 * rupees because that is what a priest types, and converts at the boundary — so
 * the stored value is never a float.
 */
const toPaise = (rupees: string) => Math.round(Number(rupees) * 100);
const toRupees = (paise?: number | null) =>
  paise === null || paise === undefined ? "" : String(paise / 100);

/**
 * Keyed on the parish by its caller so the loaded settings seed `useState`
 * directly. Copying props into state from an effect renders twice and fights
 * anything already typed.
 */
function SettingsForm({ parish }: { parish: Parish }) {
  const update = useUpdateParishSettings(parish._id);
  const settings = parish.settings;

  const [values, setValues] = useState({
    min_age_for_head: String(settings?.min_age_for_head ?? 25),
    allow_head_change_to_son: String(settings?.allow_head_change_to_son ?? true),
    min_age_for_app_login: String(settings?.min_age_for_app_login ?? 18),
    currency: settings?.currency ?? "INR",
    default_offering_minimum: toRupees(settings?.default_offering_minimum),
    parish_priest_name_ta: settings?.parish_priest_name_ta ?? "",
    feast_ta: settings?.feast_ta ?? "",
    feast_date: settings?.feast_date ?? "",
    overlap_gap_minutes: String(settings?.overlap_gap_minutes ?? 60),
  });
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);

    const age = Number(values.min_age_for_head);
    if (!Number.isInteger(age) || age < 16) {
      setError("Minimum age for head of family must be a whole number, 16 or above.");
      return;
    }

    const loginAge = Number(values.min_age_for_app_login);
    if (!Number.isInteger(loginAge) || loginAge < 1 || loginAge > 120) {
      setError("Minimum age for app access must be a whole number between 1 and 120.");
      return;
    }

    for (const [k, label] of [["parish_priest_name_ta", "Parish priest's name"], ["feast_ta", "Parish feast"]] as const) {
      if (values[k].trim() && !/[஀-௿]/.test(values[k])) {
        setError(`${label}: தமிழில் எழுதவும் / Write in Tamil`);
        return;
      }
    }

    const gap = Number(values.overlap_gap_minutes);
    if (!Number.isInteger(gap) || gap < 0 || gap > 600) {
      setError("Overlap gap must be a whole number of minutes, 0 to 600.");
      return;
    }

    const payload: Partial<ParishSettings> = {
      min_age_for_head: age,
      allow_head_change_to_son: values.allow_head_change_to_son === "true",
      min_age_for_app_login: loginAge,
      currency: values.currency,
      ...(values.default_offering_minimum.trim()
        ? { default_offering_minimum: toPaise(values.default_offering_minimum) }
        : {}),
      // Blank clears a value already saved.
      parish_priest_name_ta: values.parish_priest_name_ta.trim() || null,
      feast_ta: values.feast_ta.trim() || null,
      feast_date: values.feast_date || null,
      overlap_gap_minutes: gap,
    };

    const res = await update.mutateAsync(payload);
    if (!res.success) setError(res.message);
    else setSaved(true);
  }

  return (
    <form onSubmit={submit} className="space-y-4 max-w-2xl">
      <FormCard
        title="Head of family"
        description="Headship passes from the senior male to the spouse, and then to a son — but only once he reaches this age."
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Minimum age for head" required>
            <TextInput
              type="number"
              min={16}
              value={values.min_age_for_head}
              onChange={(e) => setValues((v) => ({ ...v, min_age_for_head: e.target.value }))}
            />
          </Field>
          <Field label="Allow headship to pass to a son">
            <Select
              value={values.allow_head_change_to_son}
              onChange={(e) =>
                setValues((v) => ({ ...v, allow_head_change_to_son: e.target.value }))
              }
            >
              <option value="true">Yes</option>
              <option value="false">No</option>
            </Select>
          </Field>
        </div>
      </FormCard>

      <FormCard
        title="App access"
        description="A member from this age is expected to carry their own phone number, because the phone is how a person signs in. It is also the age from which someone may claim their record in the app."
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field
            label="Minimum age for app access"
            required
            hint="Members below this age are not asked for a phone number."
          >
            <TextInput
              type="number"
              min={1}
              max={120}
              value={values.min_age_for_app_login}
              onChange={(e) =>
                setValues((v) => ({ ...v, min_age_for_app_login: e.target.value }))
              }
            />
          </Field>
        </div>
      </FormCard>

      <FormCard title="Offerings" description="The annual contribution, collected in two instalments.">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Currency">
            <Select
              value={values.currency}
              onChange={(e) => setValues((v) => ({ ...v, currency: e.target.value }))}
            >
              <option value="INR">INR — Indian Rupee</option>
            </Select>
          </Field>
          <Field label="Minimum annual offering" hint="In rupees. Leave blank if the parish sets no minimum.">
            <TextInput
              type="number"
              min={0}
              step="0.01"
              value={values.default_offering_minimum}
              onChange={(e) =>
                setValues((v) => ({ ...v, default_offering_minimum: e.target.value }))
              }
            />
          </Field>
        </div>
      </FormCard>

      <FormCard
        title="ஞாயிறு ஆவணங்கள் / Sunday documents"
        description="The priest's name signs the Mass schedule; the parish feast titles its day on the schedule every year."
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="பங்குத்தந்தை பெயர் / Parish priest's name">
            <TextInput
              value={values.parish_priest_name_ta}
              onChange={(e) => setValues((v) => ({ ...v, parish_priest_name_ta: e.target.value }))}
              placeholder="அருட்பணி. பெஞ்சமின் டி சூசா"
            />
          </Field>
          <Field label="பங்குத் திருவிழா / Parish feast">
            <TextInput
              value={values.feast_ta}
              onChange={(e) => setValues((v) => ({ ...v, feast_ta: e.target.value }))}
              placeholder="தூய லூர்து அன்னை திருவிழா"
            />
          </Field>
          <Field label="திருவிழா நாள் / Feast day (every year)">
            <FeastDatePicker value={values.feast_date} onChange={(d) => setValues((v) => ({ ...v, feast_date: d }))} />
          </Field>
        </div>
      </FormCard>

      <FormCard
        title="திருப்பலி நேரம் / Mass times"
        description="When you save a Mass change, any other Mass starting within this many minutes is flagged so you can cancel, move or keep it."
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="ஒன்றுக்கொன்று அருகில் (நிமிடங்கள்) / Overlap gap (minutes)" hint="A warning only — it never blocks saving.">
            <TextInput
              type="number"
              min={0}
              max={600}
              value={values.overlap_gap_minutes}
              onChange={(e) => setValues((v) => ({ ...v, overlap_gap_minutes: e.target.value }))}
            />
          </Field>
        </div>
      </FormCard>

      {saved && (
        <div className="px-4 py-3 rounded-lg text-sm font-medium" style={{ backgroundColor: "var(--success-container)", color: "var(--on-success-container)" }}>
          Settings saved.
        </div>
      )}

      <FormActions submitting={update.isPending} submitLabel="Save settings" error={error} />
    </form>
  );
}

export default function ParishSettingsScreen({
  parishId,
  breadcrumb,
  children,
}: {
  parishId: string;
  breadcrumb?: Array<{ href?: string; label: string }>;
  /** Shown below the settings form (the own-parish page adds the Churches tab). */
  children?: React.ReactNode;
}) {
  const { data, isLoading } = useParish(parishId);
  const parish = data?.data;

  return (
    <PageShell title="Parish settings" subtitle={parish?.name} breadcrumb={breadcrumb}>
      {isLoading ? (
        <p className="text-sm text-on-surface-variant">Loading…</p>
      ) : !parish ? (
        <p className="text-sm text-on-surface-variant">Parish not found.</p>
      ) : (
        <SettingsForm key={parish._id} parish={parish} />
      )}
      {children}
    </PageShell>
  );
}
