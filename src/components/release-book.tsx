"use client";

import Link from "next/link";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { type PlayItem, usePlayer } from "./player";

export type BookRelease = { slug: string; title: string; artist: string; imprint: string | null; songs: number; cover: string | null; about: string };

/**
 * Home "New releases" as a picture book (Robert, Dec 2026, after a page-turning book reference). Each spread is
 * one release: its cover on the left page, and on the right a page in the cover's own colour with the title, the
 * artist, a few lines about the album (Robert: a description beats repeating the title), and Play / Open. Turning a page flips the leaf over the spine in 3D. Turned by the arrows, the
 * row of little covers under the book, a swipe, the arrow keys, or a tap on either page (left = back,
 * right = forward). On phones the book stands upright and the pages flip over the top edge.
 *
 * Built as leaves: leaf i carries release i's details on its front (a right page) and release i+1's cover on
 * its back (the next left page). Turned leaves lie on the left, the rest on the right. The first cover and the
 * last details page sit on the boards underneath.
 */
const pad = (n: number) => String(n).padStart(2, "0");
const FLIP_MS = 1000;

export function ReleaseBook({ releases }: { releases: BookRelease[] }) {
  const n = releases.length;
  const [at, setAt] = useState(0);
  const [from, setFrom] = useState(0);
  const [tones, setTones] = useState<Record<string, Tone>>({});
  const lists = useRef(new Map<string, PlayItem[]>());
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; swiped: boolean } | null>(null);
  const p = usePlayer();

  // Page colours from each cover (the CDN allows it), and every album's songs once the book comes near, so a
  // tap on Play can start the music inside the tap (iPhone Safari refuses play() after a wait).
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        io.disconnect();
        releases.forEach((r) => {
          if (r.cover)
            toneOf(r.cover).then((t) => t && setTones((x) => ({ ...x, [r.slug]: t })));
          fetch(`/api/album/${r.slug}`)
            .then((res) => res.json())
            .then(({ items }: { items: PlayItem[] }) => lists.current.set(r.slug, items ?? []))
            .catch(() => {});
        });
      },
      { rootMargin: "600px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [releases]);

  const go = (k: number) => {
    const to = Math.max(0, Math.min(n - 1, k));
    if (to === at) return;
    setFrom(at);
    setAt(to);
  };

  const href = (r: BookRelease) => `/releases/${r.slug}`;
  const play = (r: BookRelease) => {
    if (p.current?.albumHref === href(r)) return p.toggle();
    const items = lists.current.get(r.slug);
    if (items?.length) p.playList(items, 0);
    else
      fetch(`/api/album/${r.slug}`)
        .then((res) => res.json())
        .then(({ items: it }: { items: PlayItem[] }) => it?.length && p.playList(it, 0));
  };

  const cover = (i: number) => <CoverPage r={releases[i]} />;
  const details = (i: number) => {
    const r = releases[i];
    const on = p.current?.albumHref === href(r) && p.playing;
    return <DetailsPage r={r} i={i} n={n} tone={tones[r.slug]} on={on} onPlay={() => play(r)} />;
  };

  // When several leaves turn at once (a jump from the little covers), they go one after another.
  const lo = Math.min(at, from);
  const leaves = Array.from({ length: Math.max(0, n - 1) }, (_, i) => {
    const turned = i < at;
    const moving = i >= lo && i < Math.max(at, from);
    const order = at > from ? i - lo : Math.max(at, from) - 1 - i;
    const delay = moving ? Math.max(0, order) * 90 : 0;
    return { i, turned, delay };
  });

  return (
    <div
      className="rb"
      ref={root}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(at + 1);
        else if (e.key === "ArrowLeft") go(at - 1);
      }}
    >
      <div
        className="rb-book"
        role="group"
        aria-roledescription="book"
        aria-label={`New releases, ${releases[at]?.title} (${at + 1} of ${n})`}
        style={{ "--flip": `${FLIP_MS}ms` } as CSSProperties}
        onPointerDown={(e) => (drag.current = { x: e.clientX, y: e.clientY, swiped: false })}
        onPointerUp={(e) => {
          const d = drag.current;
          if (!d) return;
          const upright = window.matchMedia("(max-width: 760px)").matches;
          const pull = upright ? e.clientY - d.y : e.clientX - d.x;
          if (Math.abs(pull) > 40) {
            d.swiped = true;
            go(at + (pull < 0 ? 1 : -1));
          }
        }}
        // A tap on a page turns it: the left (top on phones) page goes back, the right (bottom) goes forward.
        // Taps on Play / Open album, and the click that ends a swipe, don't.
        onClick={(e) => {
          if (drag.current?.swiped || (e.target as HTMLElement).closest("a,button")) return;
          const box = e.currentTarget.getBoundingClientRect();
          const upright = window.matchMedia("(max-width: 760px)").matches;
          const back = upright ? e.clientY < box.top + box.height / 2 : e.clientX < box.left + box.width / 2;
          go(at + (back ? -1 : 1));
        }}
      >
        <div className="rb-board rb-board-l">{cover(0)}</div>
        <div className="rb-board rb-board-r">{details(n - 1)}</div>
        {leaves.map(({ i, turned, delay }) => (
          <div
            key={i}
            className={`rb-leaf${turned ? " is-turned" : ""}`}
            style={{ "--z-flat": n - i, "--z-turned": i + 1, "--delay": `${delay}ms` } as CSSProperties}
          >
            <div className="rb-face rb-front" aria-hidden={i !== at || undefined}>
              {details(i)}
            </div>
            <div className="rb-face rb-back" aria-hidden={i + 1 !== at || undefined}>
              {cover(i + 1)}
            </div>
          </div>
        ))}
      </div>

      <div className="rb-bar">
        <button className="rb-arrow" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous release">
          ←
        </button>
        <ol className="rb-dots" aria-label="Releases">
          {releases.map((r, i) => (
            <li key={r.slug}>
              <button
                className={i === at ? "is-on" : ""}
                onClick={() => go(i)}
                aria-label={`${r.title} by ${r.artist}`}
                aria-current={i === at || undefined}
                style={tones[r.slug] ? ({ "--dot": tones[r.slug].bg } as CSSProperties) : undefined}
              >
                {r.cover ? <img src={r.cover} alt="" /> : null}
              </button>
            </li>
          ))}
        </ol>
        <button className="rb-arrow" onClick={() => go(at + 1)} disabled={at === n - 1} aria-label="Next release">
          →
        </button>
      </div>
    </div>
  );
}

function CoverPage({ r }: { r: BookRelease }) {
  return <div className="rb-cover">{r.cover ? <img src={r.cover} alt={`${r.title} cover`} draggable={false} /> : <span>{r.title.slice(0, 1)}</span>}</div>;
}

function DetailsPage({ r, i, n, tone, on, onPlay }: { r: BookRelease; i: number; n: number; tone?: Tone; on: boolean; onPlay: () => void }) {
  const style = tone ? ({ "--pg": tone.bg, "--pg-ink": tone.ink, "--pg-soft": tone.soft } as CSSProperties) : undefined;
  return (
    <div className={`rb-details${tone?.dark ? " is-dark" : ""}`} style={style}>
      <span className="rb-eyebrow mono">New release</span>
      <span className="rb-no mono">
        N° {pad(i + 1)} / {pad(n)}
      </span>
      <div className="rb-head">
        <h3 className="rb-title">{r.title}</h3>
        <b className="rb-artist">{r.artist}</b>
      </div>
      <p className="rb-about">{r.about}</p>
      <span className="rb-meta mono">
        {r.imprint ? `${r.imprint} · ` : ""}
        {r.songs} songs
      </span>
      <div className="rb-actions">
        <button className="rb-play" onClick={onPlay} aria-label={`${on ? "Pause" : "Play"} ${r.title}`}>
          <span aria-hidden="true">{on ? "❚❚" : "▶"}</span> {on ? "Playing" : "Play"}
        </button>
        <Link className="rb-open mono" href={`/releases/${r.slug}`}>
          Open album →
        </Link>
      </div>
    </div>
  );
}

/** A page colour from a cover: its average colour, deepened so white type reads on it (or kept light with ink). */
type Tone = { bg: string; ink: string; soft: string; dark: boolean };
function toneOf(src: string): Promise<Tone | null> {
  return new Promise((done) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = c.height = 24;
        const g = c.getContext("2d", { willReadFrequently: true });
        if (!g) return done(null);
        g.drawImage(img, 0, 0, 24, 24);
        const d = g.getImageData(0, 0, 24, 24).data;
        // Weight saturated pixels more, so a colourful cover gives its colour, not a muddy grey.
        let r = 0, gg = 0, b = 0, w = 0;
        for (let k = 0; k < d.length; k += 4) {
          const mx = Math.max(d[k], d[k + 1], d[k + 2]);
          const mn = Math.min(d[k], d[k + 1], d[k + 2]);
          const wt = 0.15 + (mx - mn) / 255;
          r += d[k] * wt;
          gg += d[k + 1] * wt;
          b += d[k + 2] * wt;
          w += wt;
        }
        const [h, s, l] = hsl(r / w, gg / w, b / w);
        const sat = Math.min(0.85, s * 1.35 + 0.08);
        const light = l > 0.62 && s < 0.25;
        const bg = light ? `hsl(${h} ${Math.round(sat * 60)}% 88%)` : `hsl(${h} ${Math.round(sat * 100)}% ${Math.round(Math.min(0.42, Math.max(0.22, l * 0.8)) * 100)}%)`;
        done({
          bg,
          dark: !light,
          ink: light ? "#0b0b0c" : "#ffffff",
          soft: light ? "rgba(11,11,12,.62)" : "rgba(255,255,255,.72)",
        });
      } catch {
        done(null);
      }
    };
    img.onerror = () => done(null);
    img.src = src;
  });
}
function hsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn;
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round(h * 60), s, l];
}
