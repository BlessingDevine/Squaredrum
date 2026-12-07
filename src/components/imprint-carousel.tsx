"use client";

import Link from "next/link";
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";

export type CarouselImprint = { slug: string; name: string; genre: string; cover: string | null; artists: number; songs: number };

/**
 * Home "imprints" section (Robert, Dec 2026, after a turning-card reference): every imprint is a square card on
 * a turning prism. The one in front faces you; its neighbours are turned away on either side like the next
 * faces of the prism. Behind it, a row of genre words in big type slides with each turn so the front card's
 * genre is always centred under it. It turns one card every few seconds while on screen (never while the
 * pointer is over it, the tab is hidden or the visitor asked for reduced motion); arrows, swipe, the keyboard
 * and tapping a side card turn it too. Tapping the front card opens that imprint.
 */
const TURN_MS = 4500;
const pad = (n: number) => String(n).padStart(2, "0");

export function ImprintCarousel({ imprints }: { imprints: CarouselImprint[] }) {
  const n = imprints.length;
  // An unbounded position: the front card is imprints[mod(v)]. Kept unbounded so the word row never rewinds.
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
      <Words genres={imprints.map((x) => x.genre)} v={v} />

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

/**
 * The big row of genre words behind the cards. Each word is placed by its measured width around the one for the
 * front card (centred), with a ring between words, so the row slides one word per turn and never jumps back when
 * the cards wrap round.
 */
function Words({ genres, v }: { genres: string[]; v: number }) {
  const n = genres.length;
  const meas = useRef<HTMLDivElement>(null);
  const [w, setW] = useState<{ word: number[]; gap: number } | null>(null);
  const mod = (k: number) => ((k % n) + n) % n;

  useLayoutEffect(() => {
    const el = meas.current;
    if (!el) return;
    const read = () => {
      const word = ([...el.children] as HTMLElement[]).map((s) => s.getBoundingClientRect().width);
      // The ring between words takes 1.1em.
      if (word.some((x) => x > 0)) setW({ word, gap: parseFloat(getComputedStyle(el).fontSize) * 1.1 });
    };
    read();
    document.fonts?.ready.then(read);
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [n]);

  // Centre of word k, measured from the centre of the front word (k = v).
  const spots: { k: number; x: number; half: number }[] = [];
  if (w) {
    const { word, gap } = w;
    const step = (k: number) => word[mod(k)] / 2 + gap + word[mod(k + 1)] / 2;
    const at = (k: number, x: number) => spots.push({ k, x, half: word[mod(k)] / 2 + gap / 2 });
    at(v, 0);
    let x = 0;
    for (let k = v; k < v + 4; k++) at(k + 1, (x += step(k)));
    x = 0;
    for (let k = v; k > v - 4; k--) at(k - 1, (x -= step(k - 1)));
  }

  return (
    <div className="ic-words" aria-hidden="true">
      <div className="ic-measure" ref={meas}>
        {genres.map((g, i) => (
          <span key={i}>{g}</span>
        ))}
      </div>
      {spots.map((s) => (
        <span
          key={s.k}
          className="ic-word"
          style={{ "--x": `${s.x}px`, "--half": `${s.half}px` } as CSSProperties}
        >
          {genres[mod(s.k)]}
        </span>
      ))}
    </div>
  );
}
