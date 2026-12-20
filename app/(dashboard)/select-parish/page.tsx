"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSwitchParish, useParishes } from "@/hooks/useParishes";
import { formatDate } from "@/lib/utils";

export default function SelectParishPage() {
  const router = useRouter();
  const { data, isLoading } = useParishes();
  const switchParish = useSwitchParish();
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const parishes = data?.data ?? [];

  async function handleSelect(parishId: string) {
    setError(null);
    setPendingId(parishId);
    try {
      const res = await switchParish.mutateAsync(parishId);
      if (!res.success) {
        setError(res.message || "Failed to select parish.");
        setPendingId(null);
        return;
      }
      router.push("/");
    } catch {
      setError("Network error. Please try again.");
      setPendingId(null);
    }
  }

  return (
    <main className="pt-0 min-h-screen" style={{ backgroundColor: "var(--surface-container-low)" }}>
      <div className="p-8 max-w-5xl mx-auto">
        <div className="mb-8 flex items-start justify-between gap-4">
          <div>
            <h3 className="text-2xl font-bold" style={{ color: "var(--primary)" }}>
              Select a Parish
            </h3>
            <p className="text-on-surface-variant mt-1">
              Pick the parish you want to manage. You can switch any time from the header.
            </p>
          </div>
          <Link
            href="/create-parish"
            className="text-on-primary font-bold px-6 py-3 rounded-lg shadow-md hover:shadow-xl active:scale-95 transition-all flex items-center gap-2"
            style={{ backgroundColor: "var(--primary)" }}
          >
            <span className="material-symbols-outlined">add_circle</span>
            New Parish
          </Link>
        </div>

        {error && (
          <div
            className="p-3 rounded-lg text-sm font-medium mb-6"
            style={{ backgroundColor: "color-mix(in srgb, var(--error) 10%, transparent)", color: "var(--error)" }}
          >
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="text-outline text-sm">Loading parishes…</div>
        ) : parishes.length === 0 ? (
          <div
            className="bg-surface-container-lowest rounded-xl shadow-sm border p-10 text-center"
            style={{ borderColor: "var(--outline-variant)" }}
          >
            <div className="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center" style={{ backgroundColor: "var(--primary-tint)" }}>
              <span className="material-symbols-outlined text-3xl" style={{ color: "var(--primary)" }}>
                location_city
              </span>
            </div>
            <h4 className="text-lg font-bold" style={{ color: "var(--primary)" }}>
              No parishes yet
            </h4>
            <p className="text-on-surface-variant mb-6 mt-1">Create the first parish to get started.</p>
            <Link
              href="/create-parish"
              className="text-on-primary font-bold px-6 py-3 rounded-lg shadow-md hover:shadow-xl active:scale-95 transition-all inline-flex items-center gap-2"
              style={{ backgroundColor: "var(--primary)" }}
            >
              <span className="material-symbols-outlined">add_circle</span>
              Create Parish
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {parishes.map((v) => (
              <button
                key={v._id}
                onClick={() => handleSelect(v._id)}
                disabled={pendingId !== null}
                className="bg-surface-container-lowest p-6 rounded-xl shadow-sm border text-left flex flex-col gap-4 hover:shadow-md hover:border-primary-container transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                style={{ borderColor: "var(--outline-variant)" }}
              >
                <div
                  className="w-12 h-12 rounded-lg flex items-center justify-center"
                  style={{ backgroundColor: "var(--primary-tint)" }}
                >
                  <span className="material-symbols-outlined" style={{ color: "var(--primary)" }}>
                    location_city
                  </span>
                </div>
                <div>
                  <h4 className="text-lg font-bold" style={{ color: "var(--on-surface)" }}>
                    {v.name}
                  </h4>
                  {v.createdAt && (
                    <p className="text-xs text-outline mt-1">
                      Created {formatDate(v.createdAt)}
                    </p>
                  )}
                </div>
                <span
                  className="text-xs font-bold uppercase tracking-wider mt-auto"
                  style={{ color: pendingId === v._id ? "var(--on-warning-container)" : "var(--primary)" }}
                >
                  {pendingId === v._id ? "Selecting…" : "Select →"}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
