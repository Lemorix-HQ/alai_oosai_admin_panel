"use client";

import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { useFormik } from "formik";
import { useState } from "react";
import { useAdminReports, useUpdateReport, useDeleteReport } from "@/src/hooks/useReports";
import { useQueryClient } from "@tanstack/react-query";
import { formatDate } from "@/lib/utils";
import TamilInput from "@/components/ui/TamilInput";
import TamilTextarea from "@/components/ui/TamilTextarea";
import LanguageToggle from "@/components/ui/LanguageToggle";
import { LangBadge } from "@/components/ui/Field";

export default function EditReportPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const queryClient = useQueryClient();

  const [apiError, setApiError] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [tamilMode, setTamilMode] = useState(true);

  // Backend has no GET /reports/:id — load from admin list and filter
  const { data: listResult, isLoading } = useAdminReports();
  const updateReport = useUpdateReport(id);
  const deleteReport = useDeleteReport();

  const report = listResult?.data?.find((r) => r.id === id);

  const formik = useFormik({
    initialValues: {
      title: report?.title ?? "",
      description: report?.description ?? "",
    },
    enableReinitialize: true,
    validate: (values) => {
      const errors: Record<string, string> = {};
      if (!values.title) errors.title = "Report title is required";
      return errors;
    },
    onSubmit: async (values, { setSubmitting }) => {
      setApiError(null);
      try {
        const res = await updateReport.mutateAsync({
          title: values.title,
          ...(values.description ? { description: values.description } : {}),
        });
        if (res.success) {
          router.push("/reports");
        } else {
          setApiError(res.message || "Failed to update report.");
        }
      } catch {
        setApiError("Network error. Please try again.");
      } finally {
        setSubmitting(false);
      }
    },
  });

  async function handleDelete() {
    await deleteReport.mutateAsync(id);
    queryClient.invalidateQueries({ queryKey: ["admin-reports"] });
    router.push("/reports");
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

  if (!report) {
    return (
      <div className="p-8">
        <p className="text-error font-semibold">Report not found.</p>
        <Link href="/reports" className="text-primary hover:underline mt-2 inline-block">← Back to Reports</Link>
      </div>
    );
  }

  return (
    <main className="p-8 min-h-screen" style={{ backgroundColor: "var(--surface-container-low)" }}>
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center text-sm font-medium" style={{ color: "var(--on-surface-variant)" }}>
        <Link href="/reports" className="hover:underline transition-colors">
          Reports
        </Link>
        <span className="mx-2" style={{ color: "var(--outline)" }}>/</span>
        <span style={{ color: "var(--on-surface)" }}>Edit Report</span>
      </nav>

      <div className="max-w-5xl mx-auto grid grid-cols-12 gap-6">
        {/* Main Form */}
        <div className="col-span-12 lg:col-span-8">
          <div
            className="bg-surface-container-lowest rounded-xl shadow-sm border overflow-hidden"
            style={{ borderColor: "var(--outline-variant)" }}
          >
            <div className="p-6 border-b flex items-center justify-between" style={{ borderColor: "var(--outline-variant)" }}>
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-bold" style={{ color: "var(--primary)" }}>
                  Edit Financial Report
                </h2>
                <span
                  className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider"
                  style={{ backgroundColor: "var(--primary-container)", color: "var(--on-primary-container)" }}
                >
                  Editing
                </span>
              </div>
            </div>

            <div className="p-8 space-y-6">
              <LanguageToggle tamilMode={tamilMode} onToggle={() => setTamilMode(!tamilMode)} />
              {apiError && (
                <div
                  className="p-3 rounded-lg text-sm font-medium"
                  style={{ backgroundColor: "color-mix(in srgb, var(--error) 10%, transparent)", color: "var(--error)" }}
                >
                  {apiError}
                </div>
              )}

              <form className="space-y-6" onSubmit={formik.handleSubmit}>
                <div>
                  <label className="block text-sm font-semibold text-on-surface mb-2">
                    Report Title <span style={{ color: "var(--error)" }}>*</span>
                  {" "}<LangBadge lang={tamilMode ? "tamil" : "english"} /></label>
                  <TamilInput
                    tamilMode={tamilMode}
                    className="w-full px-4 py-3 rounded-lg border outline-none"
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

                <div>
                  <label className="block text-sm font-semibold text-on-surface mb-2">
                    Description
                  {" "}<LangBadge lang={tamilMode ? "tamil" : "english"} /></label>
                  <TamilTextarea
                    tamilMode={tamilMode}
                    className="w-full px-4 py-3 rounded-lg border outline-none resize-none"
                    style={{ borderColor: "var(--outline-variant)", backgroundColor: "var(--surface-container-lowest)" }}
                    name="description"
                    rows={3}
                    value={formik.values.description}
                    onChange={formik.handleChange}
                  />
                </div>

                {/* Current File (read-only — PDF replacement not supported on edit) */}
                {report.pdfUrl && (
                  <div>
                    <label className="block text-sm font-semibold text-on-surface mb-2">
                      Attached PDF
                    </label>
                    <div
                      className="flex items-center gap-4 p-4 rounded-lg border"
                      style={{ backgroundColor: "var(--surface-container-low)", borderColor: "var(--outline-variant)" }}
                    >
                      <div className="w-10 h-10 rounded bg-error-container flex items-center justify-center">
                        <span className="material-symbols-outlined" style={{ color: "var(--error)" }}>
                          picture_as_pdf
                        </span>
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-bold text-on-surface">Current PDF</p>
                        <p className="text-xs text-on-surface-variant">Uploaded: {formatDate(report.createdAt)}</p>
                      </div>
                      <a
                        href={report.pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-on-surface-variant hover:text-primary transition-colors p-2 rounded"
                      >
                        <span className="material-symbols-outlined text-sm">visibility</span>
                      </a>
                    </div>
                    <p className="text-xs text-outline mt-1">PDF file cannot be replaced after upload.</p>
                  </div>
                )}

                {/* Actions */}
                <div
                  className="pt-6 flex items-center justify-between border-t"
                  style={{ borderColor: "var(--outline-variant)" }}
                >
                  <button
                    className="px-6 py-2.5 font-bold border rounded-lg transition-colors"
                    style={{ color: "var(--primary)", borderColor: "var(--primary)" }}
                    type="button"
                    onClick={() => router.push("/reports")}
                  >
                    Cancel
                  </button>
                  <button
                    className="px-8 py-2.5 font-extrabold rounded-lg shadow-lg flex items-center gap-2 transition-all active:scale-95 disabled:opacity-60"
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
                        Update Report
                        <span className="material-symbols-outlined">arrow_forward</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Danger Zone */}
          <div className="mt-4 px-2">
            <button
              className="flex items-center gap-2 font-semibold hover:underline"
              style={{ color: "var(--error)" }}
              onClick={() => setShowDeleteModal(true)}
            >
              <span className="material-symbols-outlined">delete</span>
              Delete this report
            </button>
          </div>
        </div>

        {/* Sidebar */}
        <div className="col-span-12 lg:col-span-4 space-y-4">
          <div className="bg-surface-container-lowest rounded-xl shadow-sm border p-6" style={{ borderColor: "var(--outline-variant)" }}>
            <h4 className="font-bold text-sm mb-3 uppercase tracking-wider" style={{ color: "var(--on-surface-variant)" }}>
              Report Info
            </h4>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between">
                <dt style={{ color: "var(--on-surface-variant)" }}>Uploaded</dt>
                <dd className="font-bold" style={{ color: "var(--on-surface)" }}>{formatDate(report.createdAt)}</dd>
              </div>
            </dl>
          </div>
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
                <span className="material-symbols-outlined" style={{ fontSize: "28px", color: "var(--on-error-container)" }}>
                  warning
                </span>
              </div>
              <h3 className="text-xl font-extrabold mb-2" style={{ color: "var(--on-surface)" }}>
                Delete Report?
              </h3>
              <p className="leading-relaxed" style={{ color: "var(--on-surface-variant)" }}>
                Are you sure you want to delete{" "}
                <span className="font-bold" style={{ color: "var(--on-surface)" }}>
                  {report.title}
                </span>
                ? This action is permanent and cannot be undone.
              </p>
            </div>
            <div className="px-6 py-4 flex flex-col sm:flex-row-reverse gap-3" style={{ backgroundColor: "var(--surface-container-low)" }}>
              <button
                className="w-full sm:w-auto px-6 py-2.5 font-bold rounded-lg shadow-md text-on-primary disabled:opacity-60"
                style={{ backgroundColor: "var(--error)" }}
                disabled={deleteReport.isPending}
                onClick={handleDelete}
              >
                {deleteReport.isPending ? "Deleting..." : "Delete"}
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
