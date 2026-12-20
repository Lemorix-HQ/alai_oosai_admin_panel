"use client";

import Link from "next/link";
import { useState } from "react";
import { useAdminReports, useDeleteReport } from "@/src/hooks/useReports";
import { Report } from "@/src/types";
import { formatDate } from "@/lib/utils";

const PAGE_SIZE = 10;

interface ReportsTableProps {
  initialReports: Report[];
}

export default function ReportsTable({ initialReports }: ReportsTableProps) {
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteTitle, setDeleteTitle] = useState("");
  const [page, setPage] = useState(1);

  const { data: queryResult, isLoading } = useAdminReports();
  const deleteReport = useDeleteReport();

  const reports = queryResult?.data ?? initialReports;
  const totalPages = Math.max(1, Math.ceil(reports.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = reports.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  async function handleDelete() {
    if (!deleteId) return;
    await deleteReport.mutateAsync(deleteId);
    setDeleteId(null);
    setDeleteTitle("");
  }

  return (
    <>
      <div
        className="bg-surface-container-lowest rounded-xl shadow-sm border overflow-hidden"
        style={{ borderColor: "var(--outline-variant)" }}
      >
        {isLoading ? (
          <div className="p-12 text-center text-outline font-medium">Loading reports...</div>
        ) : reports.length === 0 ? (
          <div className="p-12 text-center text-outline font-medium">No reports found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr
                  className="uppercase text-[11px] font-bold tracking-widest"
                  style={{ backgroundColor: "var(--surface-container-low)", color: "var(--on-surface-variant)" }}
                >
                  <th className="px-6 py-4 border-b" style={{ borderColor: "var(--outline-variant)" }}>Title</th>
                  <th className="px-6 py-4 border-b" style={{ borderColor: "var(--outline-variant)" }}>Upload Date</th>
                  <th className="px-6 py-4 border-b text-center" style={{ borderColor: "var(--outline-variant)" }}>File</th>
                  <th className="px-6 py-4 border-b text-right" style={{ borderColor: "var(--outline-variant)" }}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y text-sm" style={{ borderColor: "var(--outline-variant)" }}>
                {paged.map((report) => (
                  <tr key={report.id} className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-semibold" style={{ color: "var(--on-primary-container)" }}>
                        {report.title}
                      </p>
                      <p className="text-xs text-on-surface-variant">{report.description}</p>
                    </td>
                    <td className="px-6 py-4 font-medium" style={{ color: "var(--on-surface-variant)" }}>
                      {formatDate(report.createdAt)}
                    </td>
                    <td className="px-6 py-4 text-center">
                      {report.pdfUrl ? (
                        <a
                          href={report.pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center w-9 h-9 rounded hover:opacity-80 transition-opacity"
                          style={{ backgroundColor: "var(--error-container)" }}
                          title="View PDF"
                        >
                          <span className="material-symbols-outlined" style={{ color: "var(--error)" }}>
                            picture_as_pdf
                          </span>
                        </a>
                      ) : (
                        <div className="inline-flex items-center justify-center w-9 h-9 rounded" style={{ backgroundColor: "var(--error-container)" }}>
                          <span className="material-symbols-outlined" style={{ color: "var(--error)" }}>
                            picture_as_pdf
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/reports/${report.id}`}
                          className="p-2 hover:bg-surface-container rounded-lg transition-colors text-outline hover:text-primary"
                          title="View"
                        >
                          <span className="material-symbols-outlined text-xl">visibility</span>
                        </Link>
                        <Link
                          href={`/reports/${report.id}/edit`}
                          className="p-2 hover:bg-surface-container rounded-lg transition-colors"
                          style={{ color: "var(--primary)" }}
                          title="Edit"
                        >
                          <span className="material-symbols-outlined text-xl">edit</span>
                        </Link>
                        <button
                          className="p-2 hover:bg-error-container rounded-lg text-error transition-colors"
                          title="Delete"
                          onClick={() => {
                            setDeleteId(report.id);
                            setDeleteTitle(report.title);
                          }}
                        >
                          <span className="material-symbols-outlined text-xl">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div
          className="px-6 py-4 border-t flex items-center justify-between text-sm"
          style={{ backgroundColor: "color-mix(in srgb, var(--surface-container-low) 50%, transparent)", borderColor: "var(--outline-variant)" }}
        >
          <span className="text-on-surface-variant font-medium">
            Showing{" "}
            <span className="font-bold" style={{ color: "var(--primary)" }}>
              {reports.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, reports.length)}
            </span>{" "}
            of{" "}
            <span className="font-bold" style={{ color: "var(--primary)" }}>
              {reports.length}
            </span>{" "}
            results
          </span>
          <div className="flex items-center gap-4">
            <button
              className="flex items-center gap-1 font-bold disabled:text-outline disabled:cursor-not-allowed"
              style={{ color: safePage <= 1 ? undefined : "var(--primary)" }}
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <span className="material-symbols-outlined">chevron_left</span>
              Prev
            </button>
            <div className="flex items-center gap-2">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  className="h-8 w-8 rounded font-bold text-xs transition-colors"
                  style={
                    p === safePage
                      ? { backgroundColor: "var(--primary)", color: "var(--on-primary)" }
                      : { backgroundColor: "var(--surface-container)", color: "var(--on-surface-variant)" }
                  }
                  onClick={() => setPage(p)}
                >
                  {p}
                </button>
              ))}
            </div>
            <button
              className="flex items-center gap-1 font-bold disabled:text-outline disabled:cursor-not-allowed"
              style={{ color: safePage >= totalPages ? undefined : "var(--primary)" }}
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
              <span className="material-symbols-outlined">chevron_right</span>
            </button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteId && (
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
              <p style={{ color: "var(--on-surface-variant)" }} className="leading-relaxed">
                Are you sure you want to delete{" "}
                <span className="font-bold" style={{ color: "var(--on-surface)" }}>
                  {deleteTitle}
                </span>
                ? This action is permanent and cannot be undone.
              </p>
            </div>
            <div
              className="px-6 py-4 flex flex-col sm:flex-row-reverse gap-3"
              style={{ backgroundColor: "var(--surface-container-low)" }}
            >
              <button
                className="w-full sm:w-auto px-6 py-2.5 font-bold rounded-lg shadow-md transition-colors text-on-primary disabled:opacity-60"
                style={{ backgroundColor: "var(--error)" }}
                disabled={deleteReport.isPending}
                onClick={handleDelete}
              >
                {deleteReport.isPending ? "Deleting..." : "Delete"}
              </button>
              <button
                className="w-full sm:w-auto px-6 py-2.5 font-bold border rounded-lg transition-colors"
                style={{ color: "var(--on-surface-variant)", borderColor: "var(--outline-variant)" }}
                onClick={() => {
                  setDeleteId(null);
                  setDeleteTitle("");
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
