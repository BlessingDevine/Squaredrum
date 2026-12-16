"use client";

import { useRef } from "react";

/**
 * Sideways swipe on a hero image (phones): left = next, right = previous. Vertical drags still scroll the page,
 * and the tap that ends a swipe never opens the link underneath.
 */
export function useSwipe(onPrev: () => void, onNext: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  return {
    onTouchStart: (e: React.TouchEvent) => {
      const t = e.touches[0];
      start.current = { x: t.clientX, y: t.clientY };
      swiped.current = false;
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const s = start.current;
      start.current = null;
      if (!s) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - s.x;
      const dy = t.clientY - s.y;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      swiped.current = true;
      if (dx < 0) onNext();
      else onPrev();
    },
    onClickCapture: (e: React.MouseEvent) => {
      if (swiped.current) {
        e.preventDefault();
        e.stopPropagation();
        swiped.current = false;
      }
    },
    style: { touchAction: "pan-y" } as React.CSSProperties,
  };
}
