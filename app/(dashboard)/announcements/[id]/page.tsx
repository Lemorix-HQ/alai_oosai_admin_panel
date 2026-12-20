"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef, useEffect } from "react";
import { useAdminAnnouncements } from "@/src/hooks/useAnnouncements";
import { formatDate } from "@/lib/utils";

export default function AnnouncementViewPage() {
  const { id } = useParams<{ id: string }>();
  const { data: result, isLoading } = useAdminAnnouncements();
  const voiceNoteRef = useRef<HTMLAudioElement>(null);

  const announcement = result?.data?.find((a) => a.id === id);

  // Fix missing duration metadata in WebM/Ogg files recorded via MediaRecorder.
  // Without this the progress bar jumps to the end immediately on first play.
  useEffect(() => {
    const audio = voiceNoteRef.current;
    if (!audio) return;
    const onLoaded = () => {
      if (audio.duration === Infinity || isNaN(audio.duration)) {
        const onSeeked = () => {
          audio.removeEventListener("seeked", onSeeked);
          audio.currentTime = 0;
        };
        audio.addEventListener("seeked", onSeeked);
        audio.currentTime = 1e101;
      }
    };
    audio.addEventListener("loadedmetadata", onLoaded);
    return () => audio.removeEventListener("loadedmetadata", onLoaded);
  }, [announcement?.voiceNote]);

  if (isLoading) {
    return (
      <main className="p-6 min-h-[calc(100vh-64px)]" style={{ backgroundColor: "var(--surface-container-low)" }}>
        <div className="flex items-center justify-center h-64 text-outline font-medium">
          Loading announcement details...
        </div>
      </main>
    );
  }

  if (!announcement) {
    return (
      <main className="p-6 min-h-[calc(100vh-64px)]" style={{ backgroundColor: "var(--surface-container-low)" }}>
        <div className="flex flex-col items-center justify-center h-64 gap-4">
          <span className="material-symbols-outlined text-5xl text-outline">error</span>
          <p className="text-outline font-medium">Announcement not found.</p>
          <Link href="/announcements" className="font-bold text-sm" style={{ color: "var(--primary)" }}>
            Back to Announcements
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="p-6 min-h-[calc(100vh-64px)]" style={{ backgroundColor: "var(--surface-container-low)" }}>
      {/* Breadcrumbs */}
      <nav className="flex items-center text-sm font-medium mb-6" style={{ color: "var(--on-surface-variant)" }}>
        <Link href="/announcements" className="hover:underline" style={{ color: "var(--on-surface-variant)" }}>
          Announcements
        </Link>
        <span className="mx-2" style={{ color: "var(--outline)" }}>/</span>
        <span className="font-bold" style={{ color: "var(--primary)" }}>Announcement Details</span>
      </nav>

      <div className="max-w-3xl mx-auto space-y-6">
        {/* Main Card */}
        <div className="bg-surface-container-lowest rounded-xl shadow-sm border p-8" style={{ borderColor: "var(--outline-variant)" }}>
          <div className="flex items-center gap-3 mb-6 border-b pb-6" style={{ borderColor: "var(--outline-variant)" }}>
            <div className="p-3 rounded-full" style={{ backgroundColor: "var(--warning-container)" }}>
              <span className="material-symbols-outlined" style={{ color: "var(--on-warning-container)" }}>campaign</span>
            </div>
            <div>
              <h1 className="text-xl font-extrabold" style={{ color: "var(--on-surface)" }}>
                {announcement.title}
              </h1>
              <p className="text-sm text-outline mt-0.5">
                Published {formatDate(announcement.time)}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <p className="text-xs font-bold text-outline uppercase tracking-wider mb-2">Content</p>
              <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: "var(--on-surface-variant)" }}>
                {announcement.description}
              </p>
            </div>
          </div>
        </div>

        {/* Media Card */}
        {(announcement.image || announcement.video || announcement.voiceNote) && (
          <div className="bg-surface-container-lowest rounded-xl shadow-sm border p-6" style={{ borderColor: "var(--outline-variant)" }}>
            <h3 className="font-extrabold text-sm uppercase tracking-wider mb-4" style={{ color: "var(--on-surface-variant)" }}>
              Media Attachments
            </h3>
            <div className="space-y-4">
              {announcement.image && (
                <div>
                  <p className="text-xs font-bold text-outline uppercase tracking-wider mb-2">Image</p>
                  <img
                    src={announcement.image}
                    alt="Announcement image"
                    className="rounded-lg max-h-64 object-contain border"
                    style={{ borderColor: "var(--outline-variant)" }}
                  />
                </div>
              )}
              {announcement.video && (
                <div>
                  <p className="text-xs font-bold text-outline uppercase tracking-wider mb-2">Video</p>
                  <video
                    src={announcement.video}
                    controls
                    className="rounded-lg w-full max-h-64 border"
                    style={{ borderColor: "var(--outline-variant)" }}
                  />
                </div>
              )}
              {announcement.voiceNote && (
                <div>
                  <p className="text-xs font-bold text-outline uppercase tracking-wider mb-2">Voice Note</p>
                  <audio ref={voiceNoteRef} src={announcement.voiceNote} controls className="w-full" preload="metadata" />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Back Link */}
        <div>
          <Link
            href="/announcements"
            className="flex items-center gap-1.5 font-bold text-sm hover:underline w-fit"
            style={{ color: "var(--on-surface-variant)" }}
          >
            <span className="material-symbols-outlined text-lg">arrow_back</span>
            Back to Announcements
          </Link>
        </div>
      </div>
    </main>
  );
}
