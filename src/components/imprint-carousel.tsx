"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type CarouselImprint = { slug: string; name: string; genre: string; cover: string | null; logo?: string | null; artists: number; songs: number };

/**
 * Home "imprints" section (Robert, Dec 2026, after a turning-card reference): every imprint is a square card on
 * a turning prism. The one in front faces you; its neighbours are turned away on either side like the next
 * faces of the prism (the big genre words that once sat behind were dropped, Robert Dec 2026). It turns one card every few seconds while on screen (never while the
 * pointer is over it, the tab is hidden or the visitor asked for reduced motion); arrows, swipe, the keyboard
 * and tapping a side card turn it too. Tapping the front card opens that imprint.
 */
const TURN_MS = 4500;
const pad = (n: number) => String(n).padStart(2, "0");

export function ImprintCarousel({ imprints }: { imprints: CarouselImprint[] }) {
  const n = imprints.length;
  // An unbounded position: the front card is imprints[mod(v)].
  const [v, setV] = useState(0);
  const [hold, setHold] = useState(false);
  const [seen, setSeen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const mod = (k: number) => ((k % n) + n) % n;
  const front = mod(v);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!seen || hold || n < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => !document.hidden && setV((x) => x + 1), TURN_MS);
    return () => clearTimeout(t);
  }, [v, seen, hold, n]);

  const turn = (by: number) => setV((x) => x + by);

  // Signed distance of card i from the front, the short way round.
  const dist = (i: number) => {
    let d = mod(i - front);
    if (d > n / 2) d -= n;
    return d;
  };

  return (
    <div
      className="ic"
      ref={root}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHold(true)}
      onPointerLeave={() => setHold(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") turn(1);
        else if (e.key === "ArrowLeft") turn(-1);
      }}
    >
      <div
        className="ic-stage"
        role="group"
        aria-roledescription="carousel"
        aria-label="Imprints"
        onPointerDown={(e) => (drag.current = { x: e.clientX, moved: false })}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d && Math.abs(e.clientX - d.x) > 8) d.moved = true;
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          if (d && Math.abs(e.clientX - d.x) > 40) turn(e.clientX < d.x ? 1 : -1);
        }}
      >
        {imprints.map((imp, i) => {
          const d = dist(i);
          return (
            <Link
              key={imp.slug}
              href={`/imprints/${imp.slug}`}
              className={`ic-card${d === 0 ? " is-front" : ""}`}
              data-d={Math.max(-3, Math.min(3, d))}
              aria-hidden={d !== 0 || undefined}
              tabIndex={d === 0 ? 0 : -1}
              draggable={false}
              onClick={(e) => {
                if (drag.current?.moved) return e.preventDefault();
                if (d !== 0) {
                  e.preventDefault();
                  turn(d);
                }
              }}
            >
              {imp.cover ? <img src={imp.cover} alt="" loading="lazy" draggable={false} /> : null}
              <span className="ic-shade" aria-hidden="true" />
              {imp.logo ? <img className="imp-logo" src={imp.logo} alt="" loading="lazy" draggable={false} /> : null}
              {/* Everything sits at the foot: the top of each cover carries the imprint's own lettering. */}
              <span className="ic-foot">
                <span className="ic-pill">{imp.genre}</span>
                <b>{imp.name}</b>
                <span className="mono">
                  {imp.artists ? `${imp.artists} artist${imp.artists === 1 ? "" : "s"} · ` : ""}
                  {imp.songs.toLocaleString("en-US")} songs
                </span>
              </span>
            </Link>
          );
        })}
      </div>

      <div className="ic-bar">
        <button className="ic-arrow" onClick={() => turn(-1)} aria-label="Previous imprint">
          ←
        </button>
        <span className="ic-count mono" aria-live="polite">
          <b>{imprints[front]?.name}</b>
          <span>
            {pad(front + 1)} / {pad(n)}
          </span>
        </span>
        <button className="ic-arrow" onClick={() => turn(1)} aria-label="Next imprint">
          →
        </button>
        <Link className="ic-all mono" href="/imprints">
          All imprints →
        </Link>
      </div>
    </div>
  );
}
