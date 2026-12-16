"use client";

import type { Row } from "./play";
import { usePlayer } from "./player";

/** A play/pause button for one song (About page hero preview and artist cards). */
export function AboutPlay({ row, className, children }: { row: Row; className: string; children?: React.ReactNode }) {
  const p = usePlayer();
  const on = p.current?.id === row.id;
  return (
    <button
      type="button"
      className={className}
      aria-label={on && p.playing ? `Pause ${row.title}` : `Play ${row.title} by ${row.artist}`}
      onClick={() => (on ? p.toggle() : p.playList([row], 0))}
    >
      <i aria-hidden="true">{on && p.playing ? "❚❚" : "▶"}</i>
      {children}
    </button>
  );
}
