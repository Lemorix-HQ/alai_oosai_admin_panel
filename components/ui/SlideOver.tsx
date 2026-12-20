"use client";

import { useEscapeLayer } from "./escapeStack";

/**
 * A right-hand panel for short forms.
 *
 * Creating a Mandalam is four fields; sending the user to a separate route and
 * back loses their place in a list they are working down. On a phone it fills
 * the screen, which is the same thing a page would have done.
 */
export default function SlideOver({
  open,
  title,
  description,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEscapeLayer(open, onClose);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-scrim" onClick={onClose}>
      <div
        className="bg-surface-container-lowest w-full sm:max-w-md h-full overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="sticky top-0 bg-surface-container-lowest border-b px-5 py-4 flex items-start justify-between gap-3"
          style={{ borderColor: "var(--outline-variant)" }}
        >
          <div className="min-w-0">
            <h2 className="font-bold" style={{ color: "var(--primary)" }}>
              {title}
            </h2>
            {description && <p className="text-xs text-on-surface-variant mt-0.5">{description}</p>}
          </div>
          <button onClick={onClose} className="shrink-0 text-outline hover:text-on-surface-variant">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
