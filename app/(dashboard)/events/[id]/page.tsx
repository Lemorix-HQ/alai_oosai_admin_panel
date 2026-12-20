"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEvent } from "@/src/hooks/useEvents";
import { formatDate } from "@/lib/utils";

const typeConfig: Record<string, { bg: string; color: string }> = {
  event: { bg: "var(--cyan-container)", color: "var(--primary)" },
  poster: { bg: "var(--primary-container)", color: "var(--on-primary-container)" },
  promotion: { bg: "var(--purple-container)", color: "var(--on-purple-container)" },
};

export default function EventViewPage() {
  const { id } = useParams<{ id: string }>();
  const { data: result, isLoading, isError } = useEvent(id);

  const event = result?.data;

  if (isLoading) {
    return (
      <main className="p-6 min-h-[calc(100vh-64px)]" style={{ backgroundColor: "var(--surface-container-low)" }}>
        <div className="flex items-center justify-center h-64 text-outline font-medium">
          Loading event details...
        </div>
      </main>
    );
  }

  if (isError || !event) {
    return (
      <main className="p-6 min-h-[calc(100vh-64px)]" style={{ backgroundColor: "var(--surface-container-low)" }}>
        <div className="flex flex-col items-center justify-center h-64 gap-4">
          <span className="material-symbols-outlined text-5xl text-outline">error</span>
          <p className="text-outline font-medium">Event not found.</p>
          <Link href="/events" className="font-bold text-sm" style={{ color: "var(--primary)" }}>
            Back to Events
          </Link>
        </div>
      </main>
    );
  }

  const tc = typeConfig[event.type] || { bg: "var(--surface-container)", color: "var(--on-surface-variant)" };
  const isUpcoming = new Date(event.time) > new Date();

  return (
    <main className="p-6 min-h-[calc(100vh-64px)]" style={{ backgroundColor: "var(--surface-container-low)" }}>
      {/* Breadcrumbs */}
      <nav className="flex items-center text-sm font-medium mb-6" style={{ color: "var(--on-surface-variant)" }}>
        <Link href="/events" className="hover:underline" style={{ color: "var(--on-surface-variant)" }}>
          Events
        </Link>
        <span className="mx-2" style={{ color: "var(--outline)" }}>/</span>
        <span className="font-bold" style={{ color: "var(--primary)" }}>Event Details</span>
      </nav>

      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header Card */}
        <div className="bg-surface-container-lowest rounded-xl shadow-sm border overflow-hidden" style={{ borderColor: "var(--outline-variant)" }}>
          {event.image && (
            <div className="h-56 w-full overflow-hidden">
              <img src={event.image} alt={event.title} className="w-full h-full object-cover" />
            </div>
          )}
          <div className="p-8">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-center gap-3 flex-wrap">
                <span
                  className="text-[11px] font-black px-3 py-1 rounded uppercase tracking-wider"
                  style={{ backgroundColor: tc.bg, color: tc.color }}
                >
                  {event.type}
                </span>
                <span
                  className={`text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1.5 ${
                    isUpcoming ? "text-on-warning-container" : "text-outline"
                  }`}
                  style={{ backgroundColor: isUpcoming ? "var(--warning-container)" : "var(--surface-container)" }}
                >
                  <span className={`h-2 w-2 rounded-full ${isUpcoming ? "bg-warning" : "bg-outline-variant"}`}></span>
                  {isUpcoming ? "Upcoming" : "Past"}
                </span>
              </div>
              <Link
                href={`/events/${event.id}/edit`}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg font-bold text-sm transition-all hover:brightness-95"
                style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
              >
                <span className="material-symbols-outlined text-lg">edit</span>
                Edit
              </Link>
            </div>
            <h1 className="text-2xl font-extrabold mb-2" style={{ color: "var(--on-surface)" }}>
              {event.title}
            </h1>
            {event.ctaText && (
              <span
                className="inline-block text-xs font-bold px-3 py-1 rounded-full mb-4"
                style={{ backgroundColor: "var(--warning-container)", color: "var(--on-warning-container)" }}
              >
                {event.ctaText}
              </span>
            )}
          </div>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Info Card */}
          <div className="bg-surface-container-lowest rounded-xl shadow-sm border p-6 space-y-5" style={{ borderColor: "var(--outline-variant)" }}>
            <h3 className="font-extrabold text-sm uppercase tracking-wider" style={{ color: "var(--on-surface-variant)" }}>
              Event Information
            </h3>
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg" style={{ backgroundColor: "var(--primary-container)" }}>
                <span className="material-symbols-outlined text-lg" style={{ color: "var(--on-primary-container)" }}>calendar_today</span>
              </div>
              <div>
                <p className="text-xs font-bold text-outline uppercase tracking-wider">Date</p>
                <p className="font-semibold mt-0.5" style={{ color: "var(--on-surface)" }}>{formatDate(event.time)}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg" style={{ backgroundColor: "var(--primary-container)" }}>
                <span className="material-symbols-outlined text-lg" style={{ color: "var(--on-primary-container)" }}>schedule</span>
              </div>
              <div>
                <p className="text-xs font-bold text-outline uppercase tracking-wider">Time</p>
                <p className="font-semibold mt-0.5" style={{ color: "var(--on-surface)" }}>
                  {new Date(event.time).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg" style={{ backgroundColor: "var(--primary-container)" }}>
                <span className="material-symbols-outlined text-lg" style={{ color: "var(--on-primary-container)" }}>location_on</span>
              </div>
              <div>
                <p className="text-xs font-bold text-outline uppercase tracking-wider">Location</p>
                <p className="font-semibold mt-0.5" style={{ color: "var(--on-surface)" }}>{event.place}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg" style={{ backgroundColor: "var(--primary-container)" }}>
                <span className="material-symbols-outlined text-lg" style={{ color: "var(--on-primary-container)" }}>person_pin_circle</span>
              </div>
              <div>
                <p className="text-xs font-bold text-outline uppercase tracking-wider">Conductor</p>
                <p className="font-semibold mt-0.5" style={{ color: "var(--on-surface)" }}>{event.conductorName}</p>
              </div>
            </div>
          </div>

          {/* Description & Tags */}
          <div className="bg-surface-container-lowest rounded-xl shadow-sm border p-6 space-y-5" style={{ borderColor: "var(--outline-variant)" }}>
            <h3 className="font-extrabold text-sm uppercase tracking-wider" style={{ color: "var(--on-surface-variant)" }}>
              Description
            </h3>
            <p className="text-sm leading-relaxed" style={{ color: "var(--on-surface-variant)" }}>
              {event.description}
            </p>
            {event.tags && event.tags.length > 0 && (
              <div>
                <p className="text-xs font-bold text-outline uppercase tracking-wider mb-2">Tags</p>
                <div className="flex flex-wrap gap-2">
                  {event.tags.map((tag, i) => (
                    <span
                      key={i}
                      className="text-xs font-bold px-3 py-1 rounded-full"
                      style={{ backgroundColor: "var(--surface-container)", color: "var(--on-surface-variant)" }}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Back Link */}
        <div className="flex items-center gap-4">
          <Link
            href="/events"
            className="flex items-center gap-1.5 font-bold text-sm hover:underline"
            style={{ color: "var(--on-surface-variant)" }}
          >
            <span className="material-symbols-outlined text-lg">arrow_back</span>
            Back to Events
          </Link>
        </div>
      </div>
    </main>
  );
}
