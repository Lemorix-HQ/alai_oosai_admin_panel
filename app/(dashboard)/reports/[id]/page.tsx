"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useAdminReports } from "@/src/hooks/useReports";
import { formatDate } from "@/lib/utils";

export default function ReportViewPage() {
  const { id } = useParams<{ id: string }>();
  const { data: result, isLoading } = useAdminReports();

  const report = result?.data?.find((r) => r.id === id);

  if (isLoading) {
    return (
      <main className="p-6 min-h-[calc(100vh-64px)]" style={{ backgroundColor: "var(--surface-container-low)" }}>
        <div className="flex items-center justify-center h-64 text-outline font-medium">
          Loading report details...
        </div>
      </main>
    );
  }

  if (!report) {
    return (
      <main className="p-6 min-h-[calc(100vh-64px)]" style={{ backgroundColor: "var(--surface-container-low)" }}>
        <div className="flex flex-col items-center justify-center h-64 gap-4">
          <span className="material-symbols-outlined text-5xl text-outline">error</span>
          <p className="text-outline font-medium">Report not found.</p>
          <Link href="/reports" className="font-bold text-sm" style={{ color: "var(--primary)" }}>
            Back to Reports
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="p-6 min-h-[calc(100vh-64px)]" style={{ backgroundColor: "var(--surface-container-low)" }}>
      {/* Breadcrumbs */}
      <nav className="flex items-center text-sm font-medium mb-6" style={{ color: "var(--on-surface-variant)" }}>
        <Link href="/reports" className="hover:underline" style={{ color: "var(--on-surface-variant)" }}>
          Financial Reports
        </Link>
        <span className="mx-2" style={{ color: "var(--outline)" }}>/</span>
        <span className="font-bold" style={{ color: "var(--primary)" }}>Report Details</span>
      </nav>

      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header Card */}
        <div className="bg-surface-container-lowest rounded-xl shadow-sm border p-8" style={{ borderColor: "var(--outline-variant)" }}>
          <div className="flex items-start justify-between gap-4 mb-6 border-b pb-6" style={{ borderColor: "var(--outline-variant)" }}>
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-full" style={{ backgroundColor: "var(--error-container)" }}>
                <span className="material-symbols-outlined" style={{ color: "var(--error)" }}>description</span>
              </div>
              <div>
                <h1 className="text-xl font-extrabold" style={{ color: "var(--on-surface)" }}>
                  {report.title}
                </h1>
                <p className="text-sm text-outline mt-0.5">
                  Uploaded {formatDate(report.createdAt)}
                </p>
              </div>
            </div>
            <Link
              href={`/reports/${report.id}/edit`}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg font-bold text-sm transition-all hover:brightness-95 shrink-0"
              style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
            >
              <span className="material-symbols-outlined text-lg">edit</span>
              Edit
            </Link>
          </div>

          {report.description && (
            <div>
              <p className="text-xs font-bold text-outline uppercase tracking-wider mb-2">Description</p>
              <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: "var(--on-surface-variant)" }}>
                {report.description}
              </p>
            </div>
          )}
        </div>

        {/* PDF Preview Card */}
        <div className="bg-surface-container-lowest rounded-xl shadow-sm border p-6" style={{ borderColor: "var(--outline-variant)" }}>
          <h3 className="font-extrabold text-sm uppercase tracking-wider mb-4" style={{ color: "var(--on-surface-variant)" }}>
            PDF Document
          </h3>
          {report.pdfUrl ? (
            <div className="space-y-4">
              <div
                className="rounded-lg border p-6 flex flex-col items-center gap-4"
                style={{ borderColor: "var(--outline-variant)", backgroundColor: "var(--surface-container-low)" }}
              >
                <div className="p-4 rounded-full" style={{ backgroundColor: "var(--error-container)" }}>
                  <span className="material-symbols-outlined text-4xl" style={{ color: "var(--error)" }}>
                    picture_as_pdf
                  </span>
                </div>
                <p className="text-sm font-semibold" style={{ color: "var(--on-surface-variant)" }}>
                  Financial Report PDF
                </p>
                <a
                  href={report.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-6 py-2.5 rounded-lg font-bold text-sm transition-all hover:brightness-95"
                  style={{ backgroundColor: "var(--error)", color: "var(--on-primary)" }}
                >
                  <span className="material-symbols-outlined text-lg">open_in_new</span>
                  Open PDF
                </a>
              </div>
            </div>
          ) : (
            <p className="text-sm text-outline italic">No PDF attached.</p>
          )}
        </div>

        {/* Back Link */}
        <div>
          <Link
            href="/reports"
            className="flex items-center gap-1.5 font-bold text-sm hover:underline w-fit"
            style={{ color: "var(--on-surface-variant)" }}
          >
            <span className="material-symbols-outlined text-lg">arrow_back</span>
            Back to Reports
          </Link>
        </div>
      </div>
    </main>
  );
}
