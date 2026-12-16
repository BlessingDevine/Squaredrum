"use client";

import { Arrow } from "./arrow-icon";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Row } from "./play";
import { usePlayer } from "./player";
import "./release-stage.css";
import { useSwipe } from "./use-swipe";

/**
 * Top of /releases (Dec 2026, after the reference Robert liked): the newest releases one at a time, the title in
 * Anton (second half in gold) and the cover as a CD case with the disc sliding out of it. Play starts the album
 * (a series' Vol I) in the site player.
 */
export type StageRelease = {
  slug: string;
  title: string;
  artist: string;
  artistHref: string | null;
  facts: string;
  cover: string | null;
};

/** "Dibango Memories" → ["Dibango", "Memories"]; one word stays whole. */
function split(title: string): [string, string] {
  const w = title.split(" ");
  if (w.length < 2) return [title, ""];
  const k = Math.ceil(w.length / 2);
  return [w.slice(0, k).join(" "), w.slice(k).join(" ")];
}

export function ReleaseStage({ releases }: { releases: StageRelease[] }) {
  const n = releases.length;
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  const p = usePlayer();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (hold || n < 2) return;
    const t = setTimeout(() => setI((x) => (x + 1) % n), 7000);
    return () => clearTimeout(t);
  }, [i, hold, n]);
  const swipe = useSwipe(
    () => setI((x) => (x - 1 + n) % n),
    () => setI((x) => (x + 1) % n),
  );
  const r = releases[i];
  if (!r) return null;
  const go = (k: number) => setI(((k % n) + n) % n);
  const [a, b] = split(r.title);
  const long = r.title.length > 16;

  const play = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/album/${r.slug}`);
      const { items } = (await res.json()) as { items?: Row[] };
      if (items?.length) p.playList(items, 0);
    } finally {
      setBusy(false);
    }
  };

  return (
    <header
      className="rx-stage"
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
    >
      <div className="rx-copy" key={`c${i}`}>
        <h1 className={`rx-title${long ? " rx-long" : ""}`}>
          {a}
          {b && (
            <>
              <br />
              <span>{b}</span>
            </>
          )}
        </h1>
        <p className="rx-artist">
          {r.artistHref ? (
            <Link href={r.artistHref}>{r.artist}</Link>
          ) : (
            r.artist
          )}
        </p>
        <p className="rx-facts">{r.facts}</p>
        <div className="rx-actions">
          <button
            type="button"
            className="rx-btn rx-play"
            onClick={play}
            aria-busy={busy || undefined}
          >
            <span aria-hidden="true">▶</span> Play
          </button>
          <Link className="rx-btn rx-open" href={`/releases/${r.slug}`}>
            View album <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <div className="rx-nav">
          <button
            type="button"
            onClick={() => go(i - 1)}
            aria-label="Previous release"
          >
            <Arrow dir="left" />
          </button>
          <button
            type="button"
            onClick={() => go(i + 1)}
            aria-label="Next release"
          >
            <Arrow dir="right" />
          </button>
        </div>
      </div>

      <Link
        className="rx-case"
        href={`/releases/${r.slug}`}
        aria-label={r.title}
        {...swipe}
      >
        <span key={`d${i}`} className="rx-disc" aria-hidden="true" />
        {/* Solid case (dark until the picture loads), so the disc is only seen once it is out of it. */}
        <span key={i} className="rx-front">
          {r.cover && <img src={r.cover} alt="" />}
          <i className="rx-spine" />
        </span>
      </Link>
    </header>
  );
}
