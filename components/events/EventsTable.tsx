"use client";

import Link from "next/link";
import { useState } from "react";
import SearchInput from "@/components/ui/SearchInput";
import { useAdminEvents, useDeleteEvent } from "@/src/hooks/useEvents";
import { Event } from "@/src/types";
import { formatDate } from "@/lib/utils";

interface EventsTableProps {
  initialEvents: Event[];
}

const typeConfig: Record<string, { bg: string; color: string }> = {
  event: { bg: "var(--cyan-container)", color: "var(--primary)" },
  poster: { bg: "var(--primary-container)", color: "var(--on-primary-container)" },
  promotion: { bg: "var(--purple-container)", color: "var(--on-purple-container)" },
};

export default function EventsTable({ initialEvents }: EventsTableProps) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteTitle, setDeleteTitle] = useState("");

  const params =
    search || typeFilter
      ? {
          ...(search ? { search } : {}),
          ...(typeFilter ? { type: typeFilter } : {}),
        }
      : undefined;

  const { data: queryResult, isLoading } = useAdminEvents(params);
  const deleteEvent = useDeleteEvent();

  // Always prefer fresh query data so the list updates immediately after mutations
  // (delete/create). Fall back to SSR initialEvents only before the first fetch resolves.
  const rawEvents = queryResult?.data ?? initialEvents;

  const events = statusFilter
    ? rawEvents.filter((e) => {
        const isUpcoming = new Date(e.time) > new Date();
        return statusFilter === "upcoming" ? isUpcoming : !isUpcoming;
      })
    : rawEvents;

  async function handleDelete() {
    if (!deleteId) return;
    await deleteEvent.mutateAsync(deleteId);
    setDeleteId(null);
    setDeleteTitle("");
  }

  function handleClearAll() {
    setSearch("");
    setTypeFilter("");
    setStatusFilter("");
  }

  function getStatus(time: string) {
    return new Date(time) > new Date() ? "Upcoming" : "Past";
  }

  return (
    <>
      {/* Filter Card */}
      <div
        className="bg-surface-container-lowest rounded-xl p-4 shadow-sm border mb-6"
        style={{ borderColor: "var(--outline-variant)" }}
      >
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <SearchInput
            placeholder="Search events..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ borderColor: "var(--outline-variant)" }}
          />
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-outline uppercase tracking-wider">
              Type
            </label>
            <select
              className="flex-1 py-2 border rounded-lg text-sm outline-none"
              style={{ borderColor: "var(--outline-variant)" }}
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="">All</option>
              <option value="event">Event</option>
              <option value="poster">Poster</option>
              <option value="promotion">Promotion</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-outline uppercase tracking-wider">
              Status
            </label>
            <select
              className="flex-1 py-2 border rounded-lg text-sm outline-none"
              style={{ borderColor: "var(--outline-variant)" }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All</option>
              <option value="upcoming">Upcoming</option>
              <option value="past">Past</option>
            </select>
          </div>
          <div className="flex items-center justify-end">
            <button
              className="font-bold text-sm hover:underline"
              style={{ color: "var(--primary)" }}
              onClick={handleClearAll}
            >
              Clear All
            </button>
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-surface-container-lowest rounded-xl shadow-sm border overflow-hidden" style={{ borderColor: "var(--outline-variant)" }}>
        {isLoading ? (
          <div className="p-12 text-center text-outline font-medium">Loading events...</div>
        ) : events.length === 0 ? (
          <div className="p-12 text-center text-outline font-medium">No events found.</div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr
                className="border-b"
                style={{ backgroundColor: "color-mix(in srgb, var(--surface-container-low) 50%, transparent)", borderColor: "var(--outline-variant)" }}
              >
                <th className="px-6 py-4 text-xs font-black text-on-surface-variant uppercase tracking-wider">Title</th>
                <th className="px-6 py-4 text-xs font-black text-on-surface-variant uppercase tracking-wider">Type</th>
                <th className="px-6 py-4 text-xs font-black text-on-surface-variant uppercase tracking-wider">Date & Time</th>
                <th className="px-6 py-4 text-xs font-black text-on-surface-variant uppercase tracking-wider">Location</th>
                <th className="px-6 py-4 text-xs font-black text-on-surface-variant uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-black text-on-surface-variant uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: "var(--outline-variant)" }}>
              {events.map((event) => {
                const tc = typeConfig[event.type] || { bg: "var(--surface-container)", color: "var(--on-surface-variant)" };
                const status = getStatus(event.time);
                return (
                  <tr key={event.id} className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="px-6 py-4">
                      <span className="font-bold text-on-surface">{event.title}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className="text-[10px] font-black px-2 py-1 rounded uppercase tracking-wider"
                        style={{ backgroundColor: tc.bg, color: tc.color }}
                      >
                        {event.type}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-on-surface-variant">{formatDate(event.time)}</div>
                      <div className="text-[11px] text-outline">
                        {new Date(event.time).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 text-sm text-on-surface-variant">
                        <span className="material-symbols-outlined text-xs">location_on</span>
                        {event.place}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {status === "Upcoming" ? (
                        <span className="flex items-center gap-1.5 text-on-warning-container font-bold text-xs">
                          <span className="h-2 w-2 rounded-full bg-warning"></span>
                          Upcoming
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-outline font-bold text-xs">
                          <span className="h-2 w-2 rounded-full bg-outline-variant"></span>
                          Past
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/events/${event.id}`}
                          className="p-2 text-outline hover:text-primary transition-colors"
                          title="View"
                        >
                          <span className="material-symbols-outlined text-[20px]">visibility</span>
                        </Link>
                        <Link
                          href={`/events/${event.id}/edit`}
                          className="p-2 text-outline hover:text-primary transition-colors"
                          title="Edit"
                        >
                          <span className="material-symbols-outlined text-[20px]">edit</span>
                        </Link>
                        <button
                          className="p-2 text-outline hover:text-error transition-colors"
                          title="Delete"
                          onClick={() => {
                            setDeleteId(event.id);
                            setDeleteTitle(event.title);
                          }}
                        >
                          <span className="material-symbols-outlined text-[20px]">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {/* Pagination Footer */}
        <div
          className="px-6 py-4 border-t flex items-center justify-between text-sm"
          style={{ backgroundColor: "color-mix(in srgb, var(--surface-container-low) 50%, transparent)", borderColor: "var(--outline-variant)" }}
        >
          <span className="text-on-surface-variant font-medium">
            Showing{" "}
            <span className="font-bold" style={{ color: "var(--primary)" }}>
              {events.length}
            </span>{" "}
            results
          </span>
          <div className="flex items-center gap-4">
            <button className="flex items-center gap-1 text-outline cursor-not-allowed font-bold">
              <span className="material-symbols-outlined">chevron_left</span>
              Prev
            </button>
            <div className="flex items-center gap-2">
              <button
                className="h-8 w-8 rounded text-on-primary font-bold text-xs"
                style={{ backgroundColor: "var(--primary)" }}
              >
                1
              </button>
            </div>
            <button
              className="flex items-center gap-1 font-bold"
              style={{ color: "var(--primary)" }}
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
                disabled={deleteEvent.isPending}
                onClick={handleDelete}
              >
                {deleteEvent.isPending ? "Deleting..." : "Delete"}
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
