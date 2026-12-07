"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { type StackAlbum, StackPicker } from "./stack-picker";

export type RosterCard = { slug: string; name: string; line: string; image: string; isPortrait: boolean };

/**
 * The home roster as a curved wall (Robert, Dec 2026, after a reference of photo cards on the inside of a ring).
 * You stand at the centre of a cylinder: the card straight ahead is furthest away and smallest, the ones at
 * either side swing towards you and grow as they come round. The wall turns slowly while on screen (never while
 * the pointer is over it, the tab is hidden or the visitor asked for reduced motion); drag or swipe to turn it,
 * the ← → in the header turn it a few cards, and a card opens its artist. Photos are black and white until the
 * pointer is on them.
 *
 * Every card is placed on its own (Safari splits wide moving strips into tiles that lag, so no strip): each
 * frame, card i sits at arc position i * gap + turn, wrapped round the whole roster, and only the few in view
 * are drawn. The page is cached, so the server's order is the same for everyone; in the browser the cards are
 * shuffled again, so the order changes every visit (Robert, Dec 2026).
 */
const TURN_EVENT = "roster-turn";
const DRIFT_CARDS_PER_S = 1 / 3.2;

export function RosterRow({ artists }: { artists: RosterCard[] }) {
  const [order, setOrder] = useState(artists);
  const [near, setNear] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLAnchorElement | null)[]>([]);
  const tag = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const a = [...artists];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    setOrder(a);
  }, [artists]);

  useEffect(() => {
    const el = stage.current;
    const n = order.length;
    if (!el || !n) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // The wall's shape, from the stage width: P is the perspective, R the ring's radius, STEP the angle
    // between cards. The card ahead is shown at P / R of its size; one at angle a at P / (R cos a).
    let P = 0, R = 0, STEP = 0, MAX = 0;
    const shape = () => {
      const w = el.clientWidth;
      const phone = w < 700;
      STEP = ((phone ? 30 : 18) * Math.PI) / 180;
      P = w * (phone ? 0.46 : 0.27);
      R = P / (phone ? 0.78 : 0.56);
      // The furthest angle still on screen, plus a little so cards slide out past the edge.
      MAX = Math.min(Math.atan(w / 2 / P) + STEP * 0.9, (82 * Math.PI) / 180);
      el.style.perspective = `${P}px`;
      el.style.setProperty("--card", `${Math.round(R * STEP * 0.94)}px`);
    };
    shape();
    const ro = new ResizeObserver(shape);
    ro.observe(el);

    let turn = 0; // in cards
    let target: number | null = null;
    let vel = 0;
    let seen = false;
    let held = false;
    let drag: { x: number; turn: number; t: number; moved: boolean } | null = null;
    let last = performance.now();
    let raf = 0;

    const place = () => {
      for (let i = 0; i < n; i++) {
        const c = cards.current[i];
        if (!c) continue;
        // Arc position in cards, wrapped into [-n/2, n/2) so the wall never ends.
        let k = (((i - turn) % n) + n) % n;
        if (k >= n / 2) k -= n;
        const a = k * STEP;
        if (Math.abs(a) > MAX) {
          if (c.style.visibility !== "hidden") c.style.visibility = "hidden";
          continue;
        }
        c.style.visibility = "visible";
        c.style.zIndex = String(Math.round(Math.abs(a) * 100));
        c.style.transform = `translate3d(${R * Math.sin(a)}px,0,${P - R * Math.cos(a)}px) rotateY(${-a}rad)`;
      }
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (target !== null) {
        const d = target - turn;
        turn += d * Math.min(1, dt * 7);
        if (Math.abs(d) < 0.002) {
          turn = target;
          target = null;
        }
      } else if (!drag) {
        if (Math.abs(vel) > 0.01) {
          turn += vel * dt;
          vel *= Math.pow(0.04, dt);
        } else if (!still && seen && !held && !document.hidden) {
          turn += DRIFT_CARDS_PER_S * dt;
        }
      }
      place();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen) setNear(true);
    }, { rootMargin: "400px 0px" });
    io.observe(el);

    // Dragging: a card ahead moves under the finger; a flick keeps turning and slows down.
    const perPx = () => 1 / (R * STEP * (P / R));
    const down = (e: PointerEvent) => {
      drag = { x: e.clientX, turn, t: performance.now(), moved: false };
      target = null;
      vel = 0;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && tag.current) {
        const b = el.getBoundingClientRect();
        tag.current.style.translate = `${e.clientX - b.left}px ${e.clientY - b.top}px`;
      }
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 6) drag.moved = true;
      const was = turn;
      turn = drag.turn - dx * perPx();
      const now = performance.now();
      vel = ((turn - was) / Math.max(1, now - drag.t)) * 1000;
      drag.t = now;
    };
    const up = () => {
      if (!drag) return;
      if (!drag.moved) vel = 0;
      // Let the click that ends a drag through only if it was a tap.
      const moved = drag.moved;
      drag = null;
      if (moved) {
        const stop = (ev: Event) => {
          ev.preventDefault();
          ev.stopPropagation();
        };
        el.addEventListener("click", stop, { capture: true, once: true });
        setTimeout(() => el.removeEventListener("click", stop, { capture: true }), 0);
      }
    };
    const enter = (e: PointerEvent) => {
      if (e.pointerType === "mouse") held = true;
    };
    const leave = () => {
      held = false;
      up();
    };
    const onTurn = (e: Event) => {
      vel = 0;
      target = Math.round(target ?? turn) + (e as CustomEvent<number>).detail;
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    window.addEventListener(TURN_EVENT, onTurn);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      window.removeEventListener(TURN_EVENT, onTurn);
    };
  }, [order]);

  return (
    <div className="rw" ref={stage} role="group" aria-roledescription="carousel" aria-label="The roster">
      {order.map((a, i) => (
        <Link
          key={a.slug}
          ref={(el) => {
            cards.current[i] = el;
          }}
          className={`rw-card${a.isPortrait ? "" : " cover"}`}
          href={`/artists/${a.slug}`}
          draggable={false}
          onPointerEnter={() => tag.current && (tag.current.textContent = a.name)}
        >
          {near ? <img src={a.image} alt="" draggable={false} decoding="async" /> : null}
          <span className="rw-name">
            <b>{a.name}</b>
            <span className="mono">{a.line}</span>
          </span>
        </Link>
      ))}
      <span className="rw-tag mono" ref={tag} aria-hidden="true" />
    </div>
  );
}

/** The roster's ← → buttons; they sit in the section header beside "All artists" (desktop only). */
export function RosterArrows() {
  const by = (k: number) => window.dispatchEvent(new CustomEvent(TURN_EVENT, { detail: k }));
  return (
    <div className="roster-ctrl roster-ctrl-head">
      <button onClick={() => by(-3)} aria-label="Turn the roster left">
        ←
      </button>
      <button onClick={() => by(3)} aria-label="Turn the roster right">
        →
      </button>
    </div>
  );
}

export function ArtistCard({ a }: { a: RosterCard }) {
  return (
    <Link className="artist" href={`/artists/${a.slug}`}>
      <div className={`ph${a.isPortrait ? "" : " cover"}`}>
        <img src={a.image} alt={a.name} loading="lazy" />
      </div>
      <b>{a.name}</b>
      <span className="mono">{a.line}</span>
    </Link>
  );
}

/**
 * A house collection on /artists. One with several albums shows its other covers stacked behind
 * the first (up to two), like the series stacks on /releases.
 */
export function CollectionCard({ a, behind, albums }: { a: RosterCard; behind: string[]; albums: StackAlbum[] }) {
  const count = albums.length;
  const inner = (
    <>
      <div className="stack-wrap">
        {[...behind].reverse().map((src) => (
          <img key={src} className="behind" src={src} alt="" loading="lazy" />
        ))}
        <div className={`ph${a.isPortrait ? "" : " cover"}`}>
          <img src={a.image} alt={a.name} loading="lazy" />
        </div>
      </div>
      <b>{a.name}</b>
      <span className="mono">{count > 1 ? `${count} albums · ${a.line}` : a.line}</span>
    </>
  );
  // A stack opens a picker of its albums; a single album goes to the collection's page.
  return count > 1 ? (
    <StackPicker className="artist stacked" href={`/artists/${a.slug}`} title={a.name} albums={albums} more={{ href: `/artists/${a.slug}`, label: "Collection page" }}>
      {inner}
    </StackPicker>
  ) : (
    <Link className="artist" href={`/artists/${a.slug}`}>
      {inner}
    </Link>
  );
}

export type FrshStack = { name: string; artistSlug: string; line: string; images: string[]; albums: StackAlbum[]; portrait?: string };

/** Home "The FRSH Series". The page is cached, so once in the browser the series are shuffled and each stack
 *  shows a different volume in front: it changes every time the site opens (Robert, Dec 2026, as in GoSquare).
 *  The picker still lists the volumes in order. */
export function FrshGrid({ series }: { series: FrshStack[] }) {
  return <StackGrid series={series} className="grid-artists grid-collections grid-frsh" />;
}

/** /artists "The collections": the same — a new order and a different album in front every visit. A collection
 *  with a portrait keeps it in front; only the covers behind it rotate. */
export function CollectionGrid({ series }: { series: FrshStack[] }) {
  return <StackGrid series={series} className="grid-artists grid-collections" />;
}

function StackGrid({ series, className }: { series: FrshStack[]; className: string }) {
  const [order, setOrder] = useState(() => series.map((s) => ({ s, front: 0 })));
  useEffect(() => {
    const a = series.map((s) => ({ s, front: Math.floor(Math.random() * s.images.length) }));
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    setOrder(a);
  }, [series]);
  return (
    <div className={className}>
      {order.map(({ s, front }) => {
        const n = s.images.length;
        const at = (k: number) => (front + k) % n;
        // With a portrait in front, the covers behind start at the rotated album; otherwise after it.
        const skip = s.portrait ? 0 : 1;
        return (
          <CollectionCard
            key={s.name}
            a={{ slug: s.artistSlug, name: s.name, line: s.line, image: s.portrait ?? s.images[at(0)], isPortrait: !!s.portrait }}
            behind={[0, 1].map((k) => k + skip).filter((k) => k < s.albums.length).map((k) => s.albums[at(k)].cover)}
            albums={s.albums}
          />
        );
      })}
    </div>
  );
}
