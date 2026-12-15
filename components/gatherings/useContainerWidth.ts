"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Pixel width of the element `ref` is attached to, kept current.
 *
 * The charts draw at their real width (viewBox = width × height) rather than
 * scaling a fixed viewBox, because a scaled 640-wide chart on a 340px phone
 * shrinks its axis text to six pixels.
 */
export function useContainerWidth<T extends HTMLElement>(fallback = 640) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(fallback);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.floor(entry.contentRect.width);
      if (w > 0) setWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return [ref, width] as const;
}
