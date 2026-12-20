"use client";

import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { useFormik } from "formik";
import { useEffect, useState } from "react";
import { useEvent, useUpdateEvent, useDeleteEvent } from "@/src/hooks/useEvents";
import { useQueryClient } from "@tanstack/react-query";
import TamilInput from "@/components/ui/TamilInput";
import TamilTextarea from "@/components/ui/TamilTextarea";
import LanguageToggle from "@/components/ui/LanguageToggle";
import { LangBadge } from "@/components/ui/Field";
import DateInput from "@/components/ui/DateInput";

export default function EditEventPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const queryClient = useQueryClient();

  const [apiError, setApiError] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [tamilMode, setTamilMode] = useState(true);

  const { data: result, isLoading } = useEvent(id);
  const updateEvent = useUpdateEvent(id);
  const deleteEvent = useDeleteEvent();

  const event = result?.data;

  const formik = useFormik({
    initialValues: {
      title: "",
      description: "",
      place: "",
      date: "",
      time: "",
      conductorName: "",
      type: "event",
      ctaText: "",
      tags: "",
    },
    validate: (values) => {
      const errors: Record<string, string> = {};
      if (!values.title) errors.title = "Title is required";
      if (!values.description) errors.description = "Description is required";
      if (!values.place) errors.place = "Location is required";
      if (!values.conductorName) errors.conductorName = "Conductor name is required";
      if (!values.date) errors.date = "Date is required";
      if (!values.time) errors.time = "Time is required";
      return errors;
    },
    onSubmit: async (values, { setSubmitting }) => {
      setApiError(null);
      try {
        const isoTime = new Date(`${values.date}T${values.time}`).toISOString();
        const tagArr = values.tags
          ? values.tags.split(",").map((t) => t.trim()).filter(Boolean)
          : [];

        const res = await updateEvent.mutateAsync({
          title: values.title,
          description: values.description,
          place: values.place,
          time: isoTime,
          conductorName: values.conductorName,
          type: values.type,
          ...(values.ctaText ? { ctaText: values.ctaText } : {}),
          ...(tagArr.length > 0 ? { tags: tagArr } : {}),
        });

        if (res.success) {
          router.push("/events");
        } else {
          setApiError(res.message || "Failed to update event.");
        }
      } catch {
        setApiError("Network error. Please try again.");
      } finally {
        setSubmitting(false);
      }
    },
  });

  useEffect(() => {
    if (event) {
      const dt = new Date(event.time);
      const date = dt.toISOString().split("T")[0];
      const time = dt.toTimeString().slice(0, 5);
      formik.resetForm({
        values: {
          title: event.title ?? "",
          description: event.description ?? "",
          place: event.place ?? "",
          date,
          time,
          conductorName: event.conductorName ?? "",
          type: event.type ?? "event",
          ctaText: event.ctaText ?? "",
          tags: [...new Set(event.tags ?? [])].join(", "),
        },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event]);

  async function handleDelete() {
    await deleteEvent.mutateAsync(id);
    queryClient.invalidateQueries({ queryKey: ["admin-events"] });
    router.push("/events");
  }

  const fieldError = (name: string) => {
    const touched = formik.touched as Record<string, boolean>;
    const errors = formik.errors as Record<string, string>;
    return touched[name] && errors[name] ? errors[name] : null;
  };

  if (isLoading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[calc(100vh-64px)]">
        <div className="w-8 h-8 border-4 rounded-full animate-spin" style={{ borderColor: "var(--primary)", borderTopColor: "transparent" }}></div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="p-8">
        <p className="text-error font-semibold">Event not found.</p>
        <Link href="/events" className="text-primary hover:underline mt-2 inline-block">← Back to Events</Link>
      </div>
    );
  }

  return (
    <main className="pt-0 p-8 min-h-screen" style={{ backgroundColor: "var(--surface-container-low)" }}>
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center text-sm font-medium" style={{ color: "var(--on-surface-variant)" }}>
        <Link href="/events" className="hover:underline transition-colors">Events</Link>
        <span className="mx-2" style={{ color: "var(--outline)" }}>/</span>
        <span style={{ color: "var(--on-surface)" }}>Edit Event</span>
      </nav>

      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden border" style={{ borderColor: "var(--outline-variant)" }}>
          <div className="p-6 border-b flex items-center gap-3" style={{ borderColor: "var(--outline-variant)" }}>
            <h2 className="text-xl font-bold" style={{ color: "var(--primary)" }}>Edit Event</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider" style={{ backgroundColor: "var(--primary-container)", color: "var(--on-primary-container)" }}>
              Editing
            </span>
          </div>

          <div className="p-8">
            {apiError && (
              <div className="p-3 rounded-lg text-sm font-medium mb-6" style={{ backgroundColor: "color-mix(in srgb, var(--error) 10%, transparent)", color: "var(--error)" }}>
                {apiError}
              </div>
            )}

            {/* Current image (read-only — backend PATCH does not accept file uploads) */}
            {event.image && (
              <div className="mb-6 p-4 rounded-lg border" style={{ backgroundColor: "var(--surface-container-low)", borderColor: "var(--outline-variant)" }}>
                <p className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: "var(--on-surface-variant)" }}>Current Image</p>
                <img src={event.image} alt="Event cover" className="w-40 h-28 object-cover rounded-lg" />
                <p className="text-[10px] text-outline mt-2">Image replacement is not supported on edit.</p>
              </div>
            )}

            <LanguageToggle tamilMode={tamilMode} onToggle={() => setTamilMode(!tamilMode)} />

            <form
              className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6"
              onSubmit={formik.handleSubmit}
            >
              {/* Left Column */}
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold mb-1.5" style={{ color: "var(--on-surface-variant)" }}>
                    Event Title <span style={{ color: "var(--error)" }}>*</span>
                  {" "}<LangBadge lang={tamilMode ? "tamil" : "english"} /></label>
                  <TamilInput
                    tamilMode={tamilMode}
                    className="w-full rounded-lg px-4 py-2.5 border outline-none"
                    style={{ borderColor: fieldError("title") ? "var(--error)" : "var(--outline-variant)", backgroundColor: "var(--surface-container-lowest)" }}
                    name="title" type="text"
                    value={formik.values.title}
                    onChange={formik.handleChange} onBlur={formik.handleBlur}
                  />
                  {fieldError("title") && <p className="text-xs mt-1" style={{ color: "var(--error)" }}>{fieldError("title")}</p>}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold mb-1.5" style={{ color: "var(--on-surface-variant)" }}>Date <span style={{ color: "var(--error)" }}>*</span></label>
                    <div className="relative">
                      <DateInput
                        className="w-full rounded-lg px-4 py-2.5 border outline-none"
                        style={{ borderColor: fieldError("date") ? "var(--error)" : "var(--outline-variant)", backgroundColor: "var(--surface-container-lowest)" }}
                        name="date"
                        value={formik.values.date}
                        onValueChange={(iso) => formik.setFieldValue("date", iso)}
                        onBlur={formik.handleBlur}
                      />
                    </div>
                    {fieldError("date") && <p className="text-xs mt-1" style={{ color: "var(--error)" }}>{fieldError("date")}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-1.5" style={{ color: "var(--on-surface-variant)" }}>Time <span style={{ color: "var(--error)" }}>*</span></label>
                    <div className="relative">
                      <input
                        className="w-full rounded-lg pl-10 pr-4 py-2.5 border outline-none"
                        style={{ borderColor: fieldError("time") ? "var(--error)" : "var(--outline-variant)", backgroundColor: "var(--surface-container-lowest)" }}
                        name="time" type="time"
                        value={formik.values.time}
                        onChange={formik.handleChange} onBlur={formik.handleBlur}
                      />
                      <span className="material-symbols-outlined absolute left-3 top-2.5" style={{ fontSize: "20px", color: "var(--outline)" }}>schedule</span>
                    </div>
                    {fieldError("time") && <p className="text-xs mt-1" style={{ color: "var(--error)" }}>{fieldError("time")}</p>}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1.5" style={{ color: "var(--on-surface-variant)" }}>Location/Place <span style={{ color: "var(--error)" }}>*</span>{" "}<LangBadge lang={tamilMode ? "tamil" : "english"} /></label>
                  <div className="relative">
                    <TamilInput
                      tamilMode={tamilMode}
                      className="w-full rounded-lg pl-10 pr-4 py-2.5 border outline-none"
                      style={{ borderColor: fieldError("place") ? "var(--error)" : "var(--outline-variant)", backgroundColor: "var(--surface-container-lowest)" }}
                      name="place" type="text"
                      value={formik.values.place}
                      onChange={formik.handleChange} onBlur={formik.handleBlur}
                    />
                    <span className="material-symbols-outlined absolute left-3 top-2.5" style={{ fontSize: "20px", color: "var(--outline)" }}>location_on</span>
                  </div>
                  {fieldError("place") && <p className="text-xs mt-1" style={{ color: "var(--error)" }}>{fieldError("place")}</p>}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold mb-1.5" style={{ color: "var(--on-surface-variant)" }}>Conductor Name <span style={{ color: "var(--error)" }}>*</span>{" "}<LangBadge lang={tamilMode ? "tamil" : "english"} /></label>
                    <TamilInput
                      tamilMode={tamilMode}
                      className="w-full rounded-lg px-4 py-2.5 border outline-none"
                      style={{ borderColor: fieldError("conductorName") ? "var(--error)" : "var(--outline-variant)", backgroundColor: "var(--surface-container-lowest)" }}
                      name="conductorName" type="text"
                      value={formik.values.conductorName}
                      onChange={formik.handleChange} onBlur={formik.handleBlur}
                    />
                    {fieldError("conductorName") && <p className="text-xs mt-1" style={{ color: "var(--error)" }}>{fieldError("conductorName")}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-1.5" style={{ color: "var(--on-surface-variant)" }}>Event Type{" "}<LangBadge lang={tamilMode ? "tamil" : "english"} /></label>
                    <select
                      className="w-full rounded-lg px-4 py-2.5 border outline-none"
                      style={{ borderColor: "var(--outline-variant)", backgroundColor: "var(--surface-container-lowest)" }}
                      name="type" value={formik.values.type} onChange={formik.handleChange}
                    >
                      <option value="event">Event</option>
                      <option value="poster">Poster</option>
                      <option value="promotion">Promotion</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1.5" style={{ color: "var(--on-surface-variant)" }}>Tags{" "}<LangBadge lang={tamilMode ? "tamil" : "english"} /></label>
                  <TamilInput
                    tamilMode={tamilMode}
                    className="w-full rounded-lg px-4 py-2.5 border outline-none"
                    style={{ borderColor: "var(--outline-variant)", backgroundColor: "var(--surface-container-lowest)" }}
                    name="tags" type="text" placeholder="Separate with commas"
                    value={formik.values.tags} onChange={formik.handleChange}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1.5" style={{ color: "var(--on-surface-variant)" }}>CTA Text{" "}<LangBadge lang={tamilMode ? "tamil" : "english"} /></label>
                  <TamilInput
                    tamilMode={tamilMode}
                    className="w-full rounded-lg px-4 py-2.5 border outline-none"
                    style={{ borderColor: "var(--outline-variant)", backgroundColor: "var(--surface-container-lowest)" }}
                    name="ctaText" type="text" placeholder="e.g. Join Now"
                    value={formik.values.ctaText} onChange={formik.handleChange}
                  />
                </div>
              </div>

              {/* Right Column */}
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold mb-1.5" style={{ color: "var(--on-surface-variant)" }}>Description <span style={{ color: "var(--error)" }}>*</span>{" "}<LangBadge lang={tamilMode ? "tamil" : "english"} /></label>
                  <TamilTextarea
                    tamilMode={tamilMode}
                    className="w-full rounded-lg px-4 py-2.5 border outline-none"
                    style={{ borderColor: fieldError("description") ? "var(--error)" : "var(--outline-variant)", backgroundColor: "var(--surface-container-lowest)" }}
                    name="description" rows={10}
                    value={formik.values.description}
                    onChange={formik.handleChange} onBlur={formik.handleBlur}
                  />
                  {fieldError("description") && <p className="text-xs mt-1" style={{ color: "var(--error)" }}>{fieldError("description")}</p>}
                </div>
              </div>

              {/* Full Width Actions */}
              <div className="md:col-span-2 pt-6 flex items-center justify-between border-t" style={{ borderColor: "var(--outline-variant)" }}>
                <button
                  className="px-6 py-2.5 font-bold border-2 rounded-lg"
                  style={{ color: "var(--primary)", borderColor: "color-mix(in srgb, var(--primary) 10%, transparent)" }}
                  type="button" onClick={() => router.push("/events")}
                >
                  Cancel
                </button>
                <button
                  className="px-8 py-2.5 font-extrabold rounded-lg shadow-lg flex items-center gap-2 transition-all active:scale-95 disabled:opacity-60"
                  style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
                  type="submit" disabled={formik.isSubmitting}
                >
                  {formik.isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></span>
                      Updating...
                    </span>
                  ) : (
                    <>Update Event <span className="material-symbols-outlined">arrow_forward</span></>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="flex justify-start px-2">
          <button
            className="flex items-center gap-2 font-semibold hover:underline"
            style={{ color: "var(--error)" }}
            onClick={() => setShowDeleteModal(true)}
          >
            <span className="material-symbols-outlined">delete</span>
            Delete this event
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim backdrop-blur-sm">
          <div className="bg-surface-container-lowest rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="p-6">
              <div className="w-12 h-12 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: "var(--error)" }}>
                <span className="material-symbols-outlined" style={{ fontSize: "28px", color: "var(--on-error-container)" }}>warning</span>
              </div>
              <h3 className="text-xl font-extrabold mb-2" style={{ color: "var(--on-surface)" }}>Delete Event?</h3>
              <p style={{ color: "var(--on-surface-variant)" }} className="leading-relaxed">
                Are you sure you want to delete <span className="font-bold" style={{ color: "var(--on-surface)" }}>{event.title}</span>? This action cannot be undone.
              </p>
            </div>
            <div className="px-6 py-4 flex flex-col sm:flex-row-reverse gap-3" style={{ backgroundColor: "var(--surface-container-low)" }}>
              <button
                className="w-full sm:w-auto px-6 py-2.5 font-bold rounded-lg shadow-md text-on-primary disabled:opacity-60"
                style={{ backgroundColor: "var(--error)" }}
                disabled={deleteEvent.isPending} onClick={handleDelete}
              >
                {deleteEvent.isPending ? "Deleting..." : "Delete"}
              </button>
              <button
                className="w-full sm:w-auto px-6 py-2.5 font-bold border rounded-lg"
                style={{ color: "var(--on-surface-variant)", borderColor: "var(--outline-variant)" }}
                onClick={() => setShowDeleteModal(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
