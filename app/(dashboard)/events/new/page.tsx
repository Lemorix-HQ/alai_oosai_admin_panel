"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormik } from "formik";
import { useRef, useState } from "react";
import { createEventAction } from "@/src/actions/events.actions";
import TamilInput from "@/components/ui/TamilInput";
import TamilTextarea from "@/components/ui/TamilTextarea";
import LanguageToggle from "@/components/ui/LanguageToggle";
import { LangBadge } from "@/components/ui/Field";
import DateInput from "@/components/ui/DateInput";

export default function NewEventPage() {
  const router = useRouter();
  const [apiError, setApiError] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [tamilMode, setTamilMode] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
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
        const formData = new FormData();
        formData.append("title", values.title);
        formData.append("description", values.description);
        formData.append("place", values.place);
        formData.append("time", isoTime);
        formData.append("conductorName", values.conductorName);
        formData.append("type", values.type);
        if (values.ctaText) formData.append("ctaText", values.ctaText);
        if (values.tags) {
          const tagArr = values.tags.split(",").map((t) => t.trim()).filter(Boolean);
          tagArr.forEach((tag) => formData.append("tags", tag));
        }
        if (imageFile) formData.append("image", imageFile);

        const res = await createEventAction(formData);
        if (res.success) {
          router.push("/events");
        } else {
          setApiError(res.message || "Failed to create event.");
        }
      } catch {
        setApiError("Network error. Please try again.");
      } finally {
        setSubmitting(false);
      }
    },
  });

  const fieldError = (name: string) => {
    const touched = formik.touched as Record<string, boolean>;
    const errors = formik.errors as Record<string, string>;
    return touched[name] && errors[name] ? errors[name] : null;
  };

  return (
    <main className="p-6 min-h-[calc(100vh-64px)]" style={{ backgroundColor: "var(--surface-container-low)" }}>
      {/* Breadcrumbs */}
      <nav className="flex items-center text-sm font-medium mb-6" style={{ color: "var(--on-surface-variant)" }}>
        <Link href="/events" className="hover:underline transition-colors" style={{ color: "var(--on-surface-variant)" }}>
          Events
        </Link>
        <span className="mx-2" style={{ color: "var(--outline)" }}>/</span>
        <span className="font-bold" style={{ color: "var(--primary)" }}>
          Add New Event
        </span>
      </nav>

      {/* Form Card Container */}
      <section className="max-w-5xl mx-auto">
        <div className="bg-surface-container-lowest rounded-lg shadow-sm border p-8" style={{ borderColor: "var(--outline-variant)" }}>
          <div className="flex items-center gap-3 mb-8 border-b pb-6" style={{ borderColor: "var(--outline-variant)" }}>
            <span
              className="material-symbols-outlined p-2 rounded-lg"
              style={{ color: "var(--primary)", backgroundColor: "var(--primary-container)" }}
            >
              add_circle
            </span>
            <h3 className="text-2xl font-extrabold tracking-tight" style={{ color: "var(--on-surface)" }}>
              Create Event
            </h3>
          </div>

          <LanguageToggle tamilMode={tamilMode} onToggle={() => setTamilMode(!tamilMode)} />

          {apiError && (
            <div
              className="p-3 rounded-lg text-sm font-medium mb-6"
              style={{ backgroundColor: "color-mix(in srgb, var(--error) 10%, transparent)", color: "var(--error)" }}
            >
              {apiError}
            </div>
          )}

          <form className="space-y-6" onSubmit={formik.handleSubmit}>
            {/* Row 1: Event Title */}
            <div>
              <label className="block text-sm font-bold mb-1.5" style={{ color: "var(--on-surface)" }} htmlFor="title">
                Event Title <span style={{ color: "var(--error)" }}>*</span>
              {" "}<LangBadge lang={tamilMode ? "tamil" : "english"} /></label>
              <TamilInput
                tamilMode={tamilMode}
                className="w-full rounded-lg px-4 py-3 transition-all outline-none border"
                style={{
                  borderColor: fieldError("title") ? "var(--error)" : "var(--outline-variant)",
                  backgroundColor: "var(--surface)",
                  color: "var(--on-surface)",
                }}
                id="title"
                name="title"
                placeholder="Enter a descriptive title for the event"
                type="text"
                value={formik.values.title}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
              {fieldError("title") && (
                <p className="text-xs mt-1" style={{ color: "var(--error)" }}>{fieldError("title")}</p>
              )}
            </div>

            {/* Row 2: Date & Time */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-bold mb-1.5" style={{ color: "var(--on-surface)" }} htmlFor="date">
                  Date <span style={{ color: "var(--error)" }}>*</span>
                </label>
                <div className="relative">
                  <DateInput
                    className="w-full px-4 py-3 rounded-lg border outline-none transition-all"
                    style={{
                      borderColor: fieldError("date") ? "var(--error)" : "var(--outline-variant)",
                      backgroundColor: "var(--surface)",
                    }}
                    id="date"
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
                <label className="block text-sm font-bold mb-1.5" style={{ color: "var(--on-surface)" }} htmlFor="time">
                  Time <span style={{ color: "var(--error)" }}>*</span>
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--outline)" }}>
                    schedule
                  </span>
                  <input
                    className="w-full pl-10 pr-4 py-3 rounded-lg border outline-none transition-all"
                    style={{
                      borderColor: fieldError("time") ? "var(--error)" : "var(--outline-variant)",
                      backgroundColor: "var(--surface)",
                    }}
                    id="time"
                    name="time"
                    type="time"
                    value={formik.values.time}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                  />
                </div>
                {fieldError("time") && (
                  <p className="text-xs mt-1" style={{ color: "var(--error)" }}>{fieldError("time")}</p>
                )}
              </div>
            </div>

            {/* Row 3: Location & Conductor */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-bold mb-1.5" style={{ color: "var(--on-surface)" }} htmlFor="place">
                  Location / Place <span style={{ color: "var(--error)" }}>*</span>
                {" "}<LangBadge lang={tamilMode ? "tamil" : "english"} /></label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--outline)" }}>
                    location_on
                  </span>
                  <TamilInput
                    tamilMode={tamilMode}
                    className="w-full pl-10 pr-4 py-3 rounded-lg border outline-none transition-all"
                    style={{
                      borderColor: fieldError("place") ? "var(--error)" : "var(--outline-variant)",
                      backgroundColor: "var(--surface)",
                    }}
                    id="place"
                    name="place"
                    placeholder="Ex: Community Center"
                    type="text"
                    value={formik.values.place}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                  />
                </div>
                {fieldError("place") && (
                  <p className="text-xs mt-1" style={{ color: "var(--error)" }}>{fieldError("place")}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-bold mb-1.5" style={{ color: "var(--on-surface)" }} htmlFor="conductorName">
                  Conductor Name <span style={{ color: "var(--error)" }}>*</span>
                {" "}<LangBadge lang={tamilMode ? "tamil" : "english"} /></label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--outline)" }}>
                    person_pin_circle
                  </span>
                  <TamilInput
                    tamilMode={tamilMode}
                    className="w-full pl-10 pr-4 py-3 rounded-lg border outline-none transition-all"
                    style={{
                      borderColor: fieldError("conductorName") ? "var(--error)" : "var(--outline-variant)",
                      backgroundColor: "var(--surface)",
                    }}
                    id="conductorName"
                    name="conductorName"
                    placeholder="Person leading the event"
                    type="text"
                    value={formik.values.conductorName}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                  />
                </div>
                {fieldError("conductorName") && (
                  <p className="text-xs mt-1" style={{ color: "var(--error)" }}>{fieldError("conductorName")}</p>
                )}
              </div>
            </div>

            {/* Row 4: Event Type & CTA */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-bold mb-1.5" style={{ color: "var(--on-surface)" }} htmlFor="type">
                  Event Type <span style={{ color: "var(--error)" }}>*</span>
                </label>
                <select
                  className="w-full rounded-lg px-4 py-3 outline-none border transition-all"
                  style={{
                    borderColor: fieldError("type") ? "var(--error)" : "var(--outline-variant)",
                    backgroundColor: "var(--surface)",
                  }}
                  id="type"
                  name="type"
                  value={formik.values.type}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                >
                  <option value="event">Event</option>
                  <option value="poster">Poster</option>
                  <option value="promotion">Promotion</option>
                </select>
                {fieldError("type") && (
                  <p className="text-xs mt-1" style={{ color: "var(--error)" }}>{fieldError("type")}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-bold mb-1.5" style={{ color: "var(--on-surface)" }} htmlFor="ctaText">
                  CTA Text
                {" "}<LangBadge lang={tamilMode ? "tamil" : "english"} /></label>
                <TamilInput
                  tamilMode={tamilMode}
                  className="w-full rounded-lg px-4 py-3 outline-none border transition-all"
                  style={{ borderColor: "var(--outline-variant)", backgroundColor: "var(--surface)" }}
                  id="ctaText"
                  name="ctaText"
                  placeholder="Ex: Join Now, Register"
                  type="text"
                  value={formik.values.ctaText}
                  onChange={formik.handleChange}
                />
              </div>
            </div>

            {/* Row 5: Tags */}
            <div>
              <label className="block text-sm font-bold mb-1.5" style={{ color: "var(--on-surface)" }} htmlFor="tags">
                Tags
              {" "}<LangBadge lang={tamilMode ? "tamil" : "english"} /></label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--outline)" }}>
                  sell
                </span>
                <TamilInput
                  tamilMode={tamilMode}
                  className="w-full pl-10 pr-4 py-3 rounded-lg border outline-none transition-all"
                  style={{ borderColor: "var(--outline-variant)", backgroundColor: "var(--surface)" }}
                  id="tags"
                  name="tags"
                  placeholder="Enter tags separated by commas"
                  type="text"
                  value={formik.values.tags}
                  onChange={formik.handleChange}
                />
              </div>
            </div>

            {/* Row 6: Description */}
            <div>
              <label className="block text-sm font-bold mb-1.5" style={{ color: "var(--on-surface)" }} htmlFor="description">
                Description <span style={{ color: "var(--error)" }}>*</span>
              {" "}<LangBadge lang={tamilMode ? "tamil" : "english"} /></label>
              <TamilTextarea
                tamilMode={tamilMode}
                className="w-full rounded-lg px-4 py-3 border outline-none transition-all"
                style={{
                  borderColor: fieldError("description") ? "var(--error)" : "var(--outline-variant)",
                  backgroundColor: "var(--surface)",
                }}
                id="description"
                name="description"
                placeholder="Provide more details about the event..."
                rows={4}
                value={formik.values.description}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
              {fieldError("description") && (
                <p className="text-xs mt-1" style={{ color: "var(--error)" }}>{fieldError("description")}</p>
              )}
            </div>

            {/* Row 7: Cover Image */}
            <div>
              <label className="block text-sm font-bold mb-1.5" style={{ color: "var(--on-surface)" }}>
                Cover Image
              </label>
              <div
                className="relative group border-2 border-dashed rounded-xl p-10 flex flex-col items-center justify-center cursor-pointer transition-colors"
                style={{ borderColor: "color-mix(in srgb, var(--primary) 30%, transparent)", backgroundColor: "color-mix(in srgb, var(--primary-container) 5%, transparent)" }}
                onClick={() => fileInputRef.current?.click()}
              >
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
                  style={{ backgroundColor: "var(--primary-container)" }}
                >
                  <span className="material-symbols-outlined text-3xl" style={{ color: "var(--primary)" }}>
                    cloud_upload
                  </span>
                </div>
                {imageFile ? (
                  <p className="text-sm font-bold" style={{ color: "var(--primary)" }}>
                    {imageFile.name}
                  </p>
                ) : (
                  <>
                    <h4 className="text-lg font-bold tracking-tight" style={{ color: "var(--on-surface)" }}>
                      Drag & drop image here or click to browse
                    </h4>
                    <p className="text-sm mt-1 mb-6" style={{ color: "var(--outline)" }}>
                      High resolution landscape images work best (Max 5MB)
                    </p>
                  </>
                )}
                <button
                  className="px-6 py-2.5 rounded-lg font-bold hover:brightness-95 active:scale-95 transition-all shadow-sm mt-4"
                  style={{ backgroundColor: "var(--on-warning-container)", color: "var(--on-warning-container)" }}
                  type="button"
                >
                  Browse File
                </button>
                <input
                  ref={fileInputRef}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    if (e.target.files?.[0]) setImageFile(e.target.files[0]);
                  }}
                />
              </div>
            </div>
          </form>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-4 mt-10 pt-8 border-t" style={{ borderColor: "var(--outline-variant)" }}>
            <Link
              href="/events"
              className="px-8 py-3 rounded-lg font-bold border-2 transition-all active:scale-95"
              style={{ color: "var(--primary)", borderColor: "var(--primary)" }}
            >
              Cancel
            </Link>
            <button
              className="px-8 py-3 rounded-lg font-bold flex items-center gap-2 shadow-lg hover:brightness-95 active:scale-95 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ backgroundColor: "var(--on-warning-container)", color: "var(--on-warning-container)" }}
              type="submit"
              disabled={formik.isSubmitting}
              onClick={() => formik.handleSubmit()}
            >
              {formik.isSubmitting ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></span>
                  Saving...
                </span>
              ) : (
                <>
                  Save Event
                  <span className="material-symbols-outlined text-lg">arrow_forward</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Decorative Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto mt-8">
        <div className="bg-surface-container-lowest p-6 rounded-lg border shadow-sm flex items-start gap-4" style={{ borderColor: "var(--outline-variant)" }}>
          <div className="p-3 rounded-full" style={{ backgroundColor: "var(--warning-container)" }}>
            <span className="material-symbols-outlined" style={{ color: "var(--on-warning-container)" }}>lightbulb</span>
          </div>
          <div>
            <h5 className="font-bold mb-1" style={{ color: "var(--on-surface)" }}>Visual Tip</h5>
            <p className="text-sm leading-relaxed" style={{ color: "var(--on-surface-variant)" }}>
              Use bright, high-contrast posters to catch more attention on the app feed.
            </p>
          </div>
        </div>
        <div className="bg-surface-container-lowest p-6 rounded-lg border shadow-sm flex items-start gap-4" style={{ borderColor: "var(--outline-variant)" }}>
          <div className="p-3 rounded-full" style={{ backgroundColor: "var(--primary-container)" }}>
            <span className="material-symbols-outlined" style={{ color: "var(--on-primary-container)" }}>notifications_active</span>
          </div>
          <div>
            <h5 className="font-bold mb-1" style={{ color: "var(--on-surface)" }}>Push Alert</h5>
            <p className="text-sm leading-relaxed" style={{ color: "var(--on-surface-variant)" }}>
              Saving this event will automatically notify 450+ parishioners in this zone.
            </p>
          </div>
        </div>
        <div className="p-6 rounded-lg shadow-sm flex items-start gap-4 text-on-primary" style={{ backgroundColor: "var(--primary)" }}>
          <div className="p-3 rounded-full bg-on-primary/10">
            <span className="material-symbols-outlined" style={{ color: "var(--primary-container)" }}>auto_awesome</span>
          </div>
          <div>
            <h5 className="font-bold mb-1">AI Assist</h5>
            <p className="text-sm leading-relaxed" style={{ color: "color-mix(in srgb, var(--surface-container-lowest) 70%, transparent)" }}>
              Let our system generate a draft description based on your title.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
