"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormik } from "formik";
import { useState } from "react";
import { Event } from "@/src/types";
import { updateEventAction, deleteEventAction, UpdateEventPayload } from "@/src/actions/events.actions";
import TamilInput from "@/components/ui/TamilInput";
import TamilTextarea from "@/components/ui/TamilTextarea";
import LanguageToggle from "@/components/ui/LanguageToggle";
import { LangBadge } from "@/components/ui/Field";
import DateInput from "@/components/ui/DateInput";

interface EventEditFormProps {
  event: Event;
}

export default function EventEditForm({ event }: EventEditFormProps) {
  const router = useRouter();
  const [apiError, setApiError] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [tamilMode, setTamilMode] = useState(true);

  // Parse ISO date string to date and time parts
  const eventDate = event.time ? new Date(event.time).toISOString().split("T")[0] : "";
  const eventTime = event.time
    ? new Date(event.time).toTimeString().slice(0, 5)
    : "";

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      title: event.title || "",
      description: event.description || "",
      place: event.place || "",
      date: eventDate,
      time: eventTime,
      conductorName: event.conductorName || "",
      type: event.type || "event",
      ctaText: event.ctaText || "",
      tags: (event.tags || []).join(", "),
    },
    validate: (values) => {
      const errors: Record<string, string> = {};
      if (!values.title) errors.title = "This field is required";
      if (!values.description) errors.description = "Description is required";
      if (!values.place) errors.place = "This field is required";
      if (!values.conductorName) errors.conductorName = "This field is required";
      if (!values.type) errors.type = "Type is required";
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
        const payload: UpdateEventPayload = {
          title: values.title,
          description: values.description,
          place: values.place,
          time: isoTime,
          conductorName: values.conductorName,
          type: values.type,
          ...(values.ctaText ? { ctaText: values.ctaText } : {}),
          ...(tagArr.length > 0 ? { tags: tagArr } : {}),
        };

        const res = await updateEventAction(event.id, payload);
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

  async function handleDelete() {
    setDeleteLoading(true);
    try {
      const res = await deleteEventAction(event.id);
      if (res.success) {
        setShowDeleteModal(false);
        router.push("/events");
      } else {
        setApiError(res.message || "Failed to delete event.");
        setShowDeleteModal(false);
      }
    } catch {
      setApiError("Network error. Please try again.");
      setShowDeleteModal(false);
    } finally {
      setDeleteLoading(false);
    }
  }

  const fieldError = (name: string) => {
    const touched = formik.touched as Record<string, boolean>;
    const errors = formik.errors as Record<string, string>;
    return touched[name] && errors[name] ? errors[name] : null;
  };

  return (
    <main className="pt-0 p-8 min-h-screen" style={{ backgroundColor: "var(--surface-container-low)" }}>
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center text-sm font-medium" style={{ color: "var(--on-surface-variant)" }}>
        <Link href="/events" className="hover:underline transition-colors">
          Events
        </Link>
        <span className="mx-2" style={{ color: "var(--outline)" }}>/</span>
        <span style={{ color: "var(--on-surface)" }}>Edit Event</span>
      </nav>

      {/* Form Section */}
      <div className="max-w-5xl mx-auto space-y-6">
        {apiError && (
          <div
            className="p-3 rounded-lg text-sm font-medium"
            style={{ backgroundColor: "color-mix(in srgb, var(--error) 10%, transparent)", color: "var(--error)" }}
          >
            {apiError}
          </div>
        )}

        <div
          className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden border"
          style={{ borderColor: "var(--outline-variant)" }}
        >
          <div className="p-6 border-b flex items-center justify-between" style={{ borderColor: "var(--outline-variant)" }}>
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold" style={{ color: "var(--primary)" }}>
                Edit Event
              </h2>
              <span
                className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider"
                style={{ backgroundColor: "var(--primary-container)", color: "var(--on-primary-container)" }}
              >
                Editing
              </span>
            </div>
          </div>

          <div className="p-8">
            <LanguageToggle tamilMode={tamilMode} onToggle={() => setTamilMode(!tamilMode)} />
            <form
              className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6"
              onSubmit={formik.handleSubmit}
            >
              {/* Left Column: Details */}
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold mb-1.5" style={{ color: "var(--on-surface-variant)" }}>
                    Event Title <span style={{ color: "var(--error)" }}>*</span>
                  {" "}<LangBadge lang={tamilMode ? "tamil" : "english"} /></label>
                  <TamilInput
                    tamilMode={tamilMode}
                    className="w-full rounded-lg px-4 py-2.5 border outline-none"
                    style={{
                      borderColor: fieldError("title") ? "var(--error)" : "var(--outline-variant)",
                      backgroundColor: "var(--surface-container-lowest)",
                    }}
                    name="title"
                    type="text"
                    value={formik.values.title}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                  />
                  {fieldError("title") && (
                    <p className="text-xs mt-1" style={{ color: "var(--error)" }}>{fieldError("title")}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold mb-1.5" style={{ color: "var(--on-surface-variant)" }}>
                      Date <span style={{ color: "var(--error)" }}>*</span>
                    </label>
                    <div className="relative">
                      <DateInput
                        className="w-full rounded-lg px-4 py-2.5 border outline-none"
                        style={{
                          borderColor: fieldError("date") ? "var(--error)" : "var(--outline-variant)",
                          backgroundColor: "var(--surface-container-lowest)",
                        }}
                        name="date"
                        value={formik.values.date}
                        onValueChange={(iso) => formik.setFieldValue("date", iso)}
                        onBlur={formik.handleBlur}
                      />
                    </div>
                    {fieldError("date") && (
                      <p className="text-xs mt-1" style={{ color: "var(--error)" }}>{fieldError("date")}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-1.5" style={{ color: "var(--on-surface-variant)" }}>
                      Time <span style={{ color: "var(--error)" }}>*</span>
                    </label>
                    <div className="relative">
                      <input
                        className="w-full rounded-lg pl-10 pr-4 py-2.5 border outline-none"
                        style={{
                          borderColor: fieldError("time") ? "var(--error)" : "var(--outline-variant)",
                          backgroundColor: "var(--surface-container-lowest)",
                        }}
                        name="time"
                        type="time"
                        value={formik.values.time}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                      />
                      <span
                        className="material-symbols-outlined absolute left-3 top-2.5"
                        style={{ fontSize: "20px", color: "var(--outline)" }}
                      >
                        schedule
                      </span>
                    </div>
                    {fieldError("time") && (
                      <p className="text-xs mt-1" style={{ color: "var(--error)" }}>{fieldError("time")}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1.5" style={{ color: "var(--on-surface-variant)" }}>
                    Location/Place <span style={{ color: "var(--error)" }}>*</span>
                  {" "}<LangBadge lang={tamilMode ? "tamil" : "english"} /></label>
                  <div className="relative">
                    <TamilInput
                      tamilMode={tamilMode}
                      className="w-full rounded-lg pl-10 pr-4 py-2.5 border outline-none"
                      style={{
                        borderColor: fieldError("place") ? "var(--error)" : "var(--outline-variant)",
                        backgroundColor: "var(--surface-container-lowest)",
                      }}
                      name="place"
                      type="text"
                      value={formik.values.place}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                    />
                    <span
                      className="material-symbols-outlined absolute left-3 top-2.5"
                      style={{ fontSize: "20px", color: "var(--outline)" }}
                    >
                      location_on
                    </span>
                  </div>
                  {fieldError("place") && (
                    <p className="text-xs mt-1" style={{ color: "var(--error)" }}>{fieldError("place")}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold mb-1.5" style={{ color: "var(--on-surface-variant)" }}>
                      Conductor Name <span style={{ color: "var(--error)" }}>*</span>
                    {" "}<LangBadge lang={tamilMode ? "tamil" : "english"} /></label>
                    <TamilInput
                      tamilMode={tamilMode}
                      className="w-full rounded-lg px-4 py-2.5 border outline-none"
                      style={{
                        borderColor: fieldError("conductorName") ? "var(--error)" : "var(--outline-variant)",
                        backgroundColor: "var(--surface-container-lowest)",
                      }}
                      name="conductorName"
                      type="text"
                      value={formik.values.conductorName}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                    />
                    {fieldError("conductorName") && (
                      <p className="text-xs mt-1" style={{ color: "var(--error)" }}>{fieldError("conductorName")}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-1.5" style={{ color: "var(--on-surface-variant)" }}>
                      Event Type <span style={{ color: "var(--error)" }}>*</span>
                    </label>
                    <select
                      className="w-full rounded-lg px-4 py-2.5 border outline-none"
                      style={{
                        borderColor: fieldError("type") ? "var(--error)" : "var(--outline-variant)",
                        backgroundColor: "var(--surface-container-lowest)",
                      }}
                      name="type"
                      value={formik.values.type}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                    >
                      <option value="event">Event</option>
                      <option value="poster">Poster</option>
                      <option value="promotion">Promotion</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1.5" style={{ color: "var(--on-surface-variant)" }}>
                    Tags
                  {" "}<LangBadge lang={tamilMode ? "tamil" : "english"} /></label>
                  <TamilInput
                    tamilMode={tamilMode}
                    className="w-full rounded-lg px-4 py-2.5 border outline-none"
                    style={{ borderColor: "var(--outline-variant)", backgroundColor: "var(--surface-container-lowest)" }}
                    name="tags"
                    type="text"
                    value={formik.values.tags}
                    onChange={formik.handleChange}
                  />
                  <p className="mt-1.5 text-xs italic" style={{ color: "var(--outline)" }}>
                    Separate tags with commas
                  </p>
                </div>
              </div>

              {/* Right Column: Description & Image */}
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold mb-1.5" style={{ color: "var(--on-surface-variant)" }}>
                    Description <span style={{ color: "var(--error)" }}>*</span>
                  {" "}<LangBadge lang={tamilMode ? "tamil" : "english"} /></label>
                  <TamilTextarea
                    tamilMode={tamilMode}
                    className="w-full rounded-lg px-4 py-2.5 border outline-none"
                    style={{
                      borderColor: fieldError("description") ? "var(--error)" : "var(--outline-variant)",
                      backgroundColor: "var(--surface-container-lowest)",
                    }}
                    name="description"
                    rows={4}
                    value={formik.values.description}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                  />
                  {fieldError("description") && (
                    <p className="text-xs mt-1" style={{ color: "var(--error)" }}>{fieldError("description")}</p>
                  )}
                </div>

                {event.image && (
                  <div>
                    <label className="block text-sm font-semibold mb-1.5" style={{ color: "var(--on-surface-variant)" }}>
                      Cover Image
                    </label>
                    <div
                      className="rounded-xl p-4 border"
                      style={{ backgroundColor: "var(--surface-container)", borderColor: "var(--outline-variant)" }}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-32 h-24 rounded-lg overflow-hidden flex-shrink-0 shadow-sm border border-surface-container-lowest bg-primary-container">
                          <div className="w-full h-full flex items-center justify-center text-primary text-xs font-bold">
                            Current image
                          </div>
                        </div>
                        <p className="text-xs text-on-surface-variant">Image cannot be replaced after upload.</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Full Width Actions */}
              <div
                className="md:col-span-2 pt-6 flex items-center justify-between border-t"
                style={{ borderColor: "var(--outline-variant)" }}
              >
                <button
                  className="px-6 py-2.5 font-bold border-2 rounded-lg transition-colors"
                  style={{
                    color: "var(--primary)",
                    borderColor: "color-mix(in srgb, var(--primary) 10%, transparent)",
                  }}
                  type="button"
                  onClick={() => router.push("/events")}
                >
                  Cancel
                </button>
                <button
                  className="px-8 py-2.5 font-extrabold rounded-lg shadow-lg flex items-center gap-2 transition-all transform active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
                  style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
                  type="submit"
                  disabled={formik.isSubmitting}
                >
                  {formik.isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></span>
                      Updating...
                    </span>
                  ) : (
                    <>
                      Update Event
                      <span className="material-symbols-outlined">arrow_forward</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="flex justify-start px-2">
          <button
            className="flex items-center gap-2 font-semibold hover:underline group"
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
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center mb-4"
                style={{ backgroundColor: "var(--error)" }}
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: "28px", color: "var(--on-error-container)" }}
                >
                  warning
                </span>
              </div>
              <h3 className="text-xl font-extrabold mb-2" style={{ color: "var(--on-surface)" }}>
                Delete Event?
              </h3>
              <p style={{ color: "var(--on-surface-variant)" }} className="leading-relaxed">
                Are you sure you want to delete{" "}
                <span className="font-bold" style={{ color: "var(--on-surface)" }}>
                  {event.title}
                </span>
                ? This action is permanent and cannot be undone. All associated data
                will be removed.
              </p>
            </div>
            <div
              className="px-6 py-4 flex flex-col sm:flex-row-reverse gap-3"
              style={{ backgroundColor: "var(--surface-container-low)" }}
            >
              <button
                className="w-full sm:w-auto px-6 py-2.5 font-bold rounded-lg shadow-md transition-colors text-on-primary disabled:opacity-60"
                style={{ backgroundColor: "var(--error)" }}
                disabled={deleteLoading}
                onClick={handleDelete}
              >
                {deleteLoading ? "Deleting..." : "Delete"}
              </button>
              <button
                className="w-full sm:w-auto px-6 py-2.5 font-bold border rounded-lg transition-colors"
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
