"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { type StackAlbum, StackPicker } from "./stack-picker";

export type RosterCard = {
  slug: string;
  name: string;
  line: string;
  image: string;
  isPortrait: boolean;
  /** /artists wall only: an "In their own words" answer shown on the card while it is in front, and its moods. */
  words?: { q: string; a: string } | null;
  moods?: string[];
};

/**
 * The home roster as a curved wall (Robert, Dec 2026, after a reference of photo cards on the inside of a ring).
 * You stand at the centre of a cylinder: the card straight ahead is furthest away and smallest, the ones at
 * either side swing towards you and grow as they come round. The wall turns slowly while on screen (never while
 * the pointer is over it, the tab is hidden or the visitor asked for reduced motion); drag or swipe to turn it,
 * the ← → in the header turn it a few cards. A tap on a card brings it to the front centre; a second tap opens
 * its artist. Photos are black and white until the
 * pointer is on them.
 *
 * The first time it comes into view it plays an opening: the cards stream in around a ring seen from above,
 * then the view swoops into the middle and the ring opens out into the wall (skipped for reduced motion).
 *
 * Every card is placed on its own (Safari splits wide moving strips into tiles that lag, so no strip): each
 * frame, card i sits at arc position i * gap + turn, wrapped round the whole roster, and only the few in view
 * are drawn. The page is cached, so the server's order is the same for everyone; in the browser the cards are
 * shuffled again, so the order changes every visit (Robert, Dec 2026).
 */
const TURN_EVENT = "roster-turn";
/** /artists: bring the artist with this slug to the front (the names under the wall). */
export const PICK_EVENT = "roster-pick";
/** /artists: the slugs the search and moods leave (null = all); the wall then only brings those forward. */
export const FILTER_EVENT = "roster-filter";
const DRIFT_CARDS_PER_S = 1 / 3.2;

export function RosterRow({ artists, auto = false }: { artists: RosterCard[]; auto?: boolean }) {
  const [order, setOrder] = useState(artists);
  const [near, setNear] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLAnchorElement | null)[]>([]);
  const tag = useRef<HTMLSpanElement>(null);
  const [front, setFront] = useState<number | null>(null);
  const [flipped, setFlipped] = useState<number | null>(null);
  const [shown, setShown] = useState<Set<string> | null>(null);
  const allow = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!auto) return;
    const onFilter = (e: Event) => {
      const slugs = (e as CustomEvent<string[] | null>).detail;
      const set = slugs ? new Set(slugs) : null;
      allow.current = set;
      setShown(set);
    };
    window.addEventListener(FILTER_EVENT, onFilter);
    return () => window.removeEventListener(FILTER_EVENT, onFilter);
  }, [auto]);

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
    let P = 0, R = 0, STEP = 0, MAX = 0, POP = 0;
    const shape = () => {
      const w = el.clientWidth;
      const phone = w < 700;
      STEP = ((phone ? 30 : 18) * Math.PI) / 180;
      // Home on computers: the whole wall 20% closer, so the cards settle 20% bigger (Robert, Dec 2026).
      P = w * (phone ? 0.46 : auto ? 0.27 : 0.27 * 1.2);
      R = P / (phone ? 0.78 : 0.56);
      // How far a focused card comes forward: less on phones, where the front card would otherwise fill the screen.
      POP = auto ? (phone ? 0.6 : 0.74) : 0.58;
      // …and never so far that it outgrows the stage (wide screens): its height P·card / (R·(1 − POP)) stays
      // within 90% of the stage's height, so the top of the photo isn't cut off.
      const h = el.clientHeight;
      if (h) POP = Math.max(0, Math.min(POP, 1 - (STEP * 0.94 * P) / (0.9 * h)));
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

    // The opening, played once when the wall first comes into view (Robert, Dec 2026, after a reference): the
    // cards stream in one after another around a ring seen from above and outside, the ring turns for a moment,
    // then the view swoops down into the middle and the ring opens out into the wall. `intro` is seconds since
    // it started (null until then); `m` goes 0 (ring) → 1 (wall).
    // A tap or click on a card turns the wall until that card is front and centre, and brings it forward;
    // a second tap on it opens the artist (Robert, Dec 2026). Dragging, the arrows or a tap on the empty
    // wall let it go back.
    let focus: number | null = null;
    // /artists: the card turned to its own-words answer (the wall waits while one is open).
    let flip: number | null = null;
    const pops = new Array<number>(n).fill(0);
    const setFocus = (i: number | null) => {
      if (i !== focus) flip = null;
      if (focus !== null) cards.current[focus]?.classList.remove("is-on");
      focus = i;
      if (i !== null) cards.current[i]?.classList.add("is-on");
      setFront(i);
      setFlipped(flip);
    };

    let intro: number | null = null;
    // The /artists page (auto): no opening and no drift; instead one card at a time comes forward to the front
    // centre for a few seconds, goes back, and the wall turns on to the next (Robert, Dec 2026, after a reference).
    let done = still || auto;
    let popClock = 0;
    const POP_HOLD_S = 2.8;
    const STREAM_S = 1.5, HOLD_S = 0.5, SWOOP_S = 1.7;
    const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const finish = () => {
      done = true;
      intro = null;
    };

    const place = () => {
      const t = intro ?? 0;
      const m = done ? 1 : ease(Math.min(1, Math.max(0, (t - STREAM_S - HOLD_S) / SWOOP_S)));
      const lerp = (a: number, b: number) => a + (b - a) * m;
      // Ring and wall are the same cylinder: as it opens, the cards spread from all round the ring (2π / n
      // apart) to the wall's spacing, and the ring shrinks to the wall's radius.
      const ringR = (R * n * STEP) / (2 * Math.PI);
      const gap = lerp((2 * Math.PI) / n, STEP);
      const rad = lerp(ringR, R);
      // The camera: from above and outside the ring, looking down at it, to the middle, looking level.
      const tilt = (24 * Math.PI) / 180;
      const far = ringR * 1.6;
      const camY = lerp(-far * Math.sin(tilt), 0);
      const camZ = lerp(far * Math.cos(tilt), 0);
      const pitch = lerp(-tilt, 0);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      for (let i = 0; i < n; i++) {
        const c = cards.current[i];
        if (!c) continue;
        // Arc position in cards, wrapped into [-n/2, n/2) so the wall never ends.
        let k = (((i - turn) % n) + n) % n;
        if (k >= n / 2) k -= n;
        let a = k * gap;
        // Streaming in: each card arrives in turn from further round the ring, fading up as it comes.
        let arrive = 1;
        if (!done) {
          const order = (((i % n) + n) % n) / n;
          arrive = Math.min(1, Math.max(0, (t - order * STREAM_S * 0.7) / (STREAM_S * 0.3)));
          a += (1 - ease(arrive)) * 1.4;
        }
        // World point on the cylinder (axis through the camera's final place), then into camera space.
        const x = rad * Math.sin(a);
        const y = -camY;
        const z = -rad * Math.cos(a) - camZ;
        const cy = y * cp - z * sp;
        const cz = y * sp + z * cp;
        const hide = cz > -P * 0.12 || Math.abs(a) > Math.PI || (m === 1 && Math.abs(a) > MAX) || arrive === 0;
        if (hide) {
          if (c.style.visibility !== "hidden") c.style.visibility = "hidden";
          continue;
        }
        c.style.visibility = "visible";
        c.style.opacity = arrive < 1 ? String(arrive) : "";
        // The chosen card comes forward out of the wall, towards you.
        const pop = pops[i];
        const fz = cz + pop * R * POP;
        c.style.zIndex = String(Math.round(20000 + fz + pop * 50000));
        // A card on the near side of the ring has its back to you; turn it round so its photo faces you too.
        const back = rad + camZ * Math.cos(a) < 0;
        c.style.transform = `translate3d(${x}px,${cy}px,${P + fz}px) rotateX(${pitch}rad) rotateY(${back ? Math.PI - a : -a}rad)`;
      }
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (intro !== null) {
        intro += dt;
        if (intro >= STREAM_S + HOLD_S + SWOOP_S) finish();
      }
      for (let i = 0; i < n; i++) {
        const want = i === focus ? 1 : 0;
        pops[i] += (want - pops[i]) * Math.min(1, dt * 7);
        if (Math.abs(want - pops[i]) < 0.001) pops[i] = want;
      }
      if (auto && !still && seen && !held && !drag && flip === null && !document.hidden) {
        popClock += dt;
        if (popClock > (focus === null ? 0.9 : POP_HOLD_S)) {
          popClock = 0;
          const base = Math.round(target ?? turn);
          const cur = ((base % n) + n) % n;
          // The next card along; while a search or mood is on, the next one that matches.
          let k = focus === null ? 0 : 1;
          const ok = allow.current;
          if (ok && ok.size) {
            while (k < n && !ok.has(order[(cur + k) % n].slug)) k++;
            if (k >= n) k = 0;
          }
          target = base + k;
          setFocus((cur + k) % n);
        }
      }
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
        } else if (!auto && !still && seen && !held && focus === null && !document.hidden) {
          turn += DRIFT_CARDS_PER_S * dt * (done ? 1 : 2.5);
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
    const go = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      go.disconnect();
      if (!done) intro = 0;
    }, { threshold: 0.45 });
    go.observe(el);

    // Dragging: a card ahead moves under the finger; a flick keeps turning and slows down.
    const perPx = () => 1 / (R * STEP * (P / R));
    const down = (e: PointerEvent) => {
      finish();
      drag = { x: e.clientX, turn, t: performance.now(), moved: false };
      target = null;
      vel = 0;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && tag.current) {
        const b = el.getBoundingClientRect();
        tag.current.style.translate = `${e.clientX - b.left}px ${e.clientY - b.top}px`;
        // On the right half the tag sits to the left of the pointer, so it stays clear of the card and the edge.
        tag.current.classList.toggle("is-left", e.clientX - b.left > b.width / 2);
      }
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 6 && !drag.moved) {
        drag.moved = true;
        setFocus(null);
      }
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
      finish();
      setFocus(null);
      vel = 0;
      target = Math.round(target ?? turn) + (e as CustomEvent<number>).detail;
    };
    const bring = (i: number) => {
      finish();
      vel = 0;
      let k = (((i - turn) % n) + n) % n;
      if (k >= n / 2) k -= n;
      target = turn + k;
      setFocus(i);
      popClock = 0;
    };
    const onPick = (e: Event) => {
      const i = order.findIndex((a) => a.slug === (e as CustomEvent<string>).detail);
      if (i >= 0) bring(i);
    };
    const pick = (e: MouseEvent) => {
      const card = (e.target as HTMLElement).closest<HTMLAnchorElement>(".rw-card");
      const i = card ? cards.current.indexOf(card) : -1;
      if (i < 0) {
        setFocus(null);
        return;
      }
      // The own-words button: turn the card over (or back), bringing it to the front first if need be.
      if ((e.target as HTMLElement).closest(".rw-flip")) {
        e.preventDefault();
        const open = flip !== i;
        if (focus !== i) bring(i);
        flip = open ? i : null;
        setFlipped(flip);
        popClock = 0;
        return;
      }
      // Already front and centre: let the link open the artist.
      if (focus === i && pops[i] > 0.6) return;
      e.preventDefault();
      bring(i);
    };
    el.addEventListener("click", pick);
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    window.addEventListener(TURN_EVENT, onTurn);
    window.addEventListener(PICK_EVENT, onPick);
    return () => {
      window.removeEventListener(PICK_EVENT, onPick);
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      go.disconnect();
      el.removeEventListener("click", pick);
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      window.removeEventListener(TURN_EVENT, onTurn);
    };
  }, [order, auto]);

  const pad = (k: number) => String(k).padStart(2, "0");
  return (
    <>
    <div className={`rw${auto ? " rw-auto" : ""}`} ref={stage} role="group" aria-roledescription="carousel" aria-label="The roster">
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
          {/* /artists: the corner button turns the front card to one of the artist's own-words answers, over
              the photo at half strength (Robert, Dec 2026). It sits inside the link, so it is a span the wall's
              click handler catches. */}
          {auto && a.words ? (
            <>
              <span className="rw-flip" role="button" aria-label={`${a.name} in their own words`} aria-pressed={flipped === i}>
                {flipped === i ? "×" : "“"}
              </span>
              <span className="rw-back" aria-hidden={flipped !== i}>
                <span className="mono">{a.words.q}</span>
                <span>{a.words.a}</span>
              </span>
            </>
          ) : null}
          <span className="rw-name">
            <b>{a.name}</b>
            <span className="mono">{a.line}</span>
          </span>
        </Link>
      ))}
      <span className="rw-tag mono" ref={tag} aria-hidden="true" />
    </div>
    {/* /artists: every name under the wall, numbered; the one in front is underlined, a tap brings one forward. */}
    {auto ? (
      <ol className="rw-names wrap" aria-label="All artists">
        {order.map((a, i) => (
          <li key={a.slug} hidden={shown ? !shown.has(a.slug) : undefined} data-slug={a.slug} data-text={`${a.name} ${a.line}`.toLowerCase()} data-moods={(a.moods ?? []).join("|")}>
            <button
              type="button"
              className={front === i ? "is-on" : ""}
              aria-current={front === i || undefined}
              onClick={() => window.dispatchEvent(new CustomEvent(PICK_EVENT, { detail: a.slug }))}
            >
              <sup className="mono">{pad(i + 1)}</sup>
              {a.name}
            </button>
          </li>
        ))}
      </ol>
    ) : null}
    </>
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
