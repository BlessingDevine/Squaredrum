"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { type PlayItem, usePlayer, useProgress } from "./player";

export type Slide = {
  name: string;
  line: string;
  portrait: string;
  drop: string;
  items: PlayItem[];
};

/**
 * The home hero (Swiss poster, live since Dec 2026; Robert picked it from three samples over the glass hero).
 * White paper on a 12-column grid: the title set huge on the left, the artist's photo on the right beside a
 * solid gold block (never covered), and an index of every artist along the foot. Rotates through every artist
 * with a portrait (see heroSlides); rotation holds once the shown artist's album is in the player. The photo
 * is black and white until hovered or playing.
 */
function useShow(slides: Slide[]) {
  const [i, setI] = useState(0);
  const [last, setLast] = useState<number | null>(null);
  const p = usePlayer();
  const s = slides[i];
  const isThis = !!s && !!p.current && s.items.some((x) => x.id === p.current!.id);
  const on = isThis && p.playing;

  useEffect(() => {
    if (slides.length < 2 || isThis) return;
    const t = setTimeout(() => go(i + 1), 7000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, slides.length, isThis]);

  useEffect(() => {
    const next = slides[(i + 1) % slides.length];
    if (next) new Image().src = next.portrait;
  }, [i, slides]);

  // The photo changes in place: the new one fades in over the one before (kept underneath until it has).
  function go(n: number) {
    setLast(i);
    setI((n + slides.length) % slides.length);
  }
  const play = () => (isThis ? p.toggle() : s && p.playList(s.items));
  const album = s?.drop.split(" — ")[0] ?? "";
  const [label, genre] = (s?.line ?? "").split(" · ");
  return { i, s, go, last, on, isThis, play, album, label: label ?? "", genre: genre ?? label ?? "", n: slides.length, now: p.current };
}

const pad = (n: number) => String(n).padStart(2, "0");
const PlayIcon = ({ on }: { on: boolean }) =>
  on ? (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="6" y="5" width="4" height="14" rx="1" />
      <rect x="14" y="5" width="4" height="14" rx="1" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 5.5v13l11-6.5z" />
    </svg>
  );

/** `logo`: the Dec 2026 logo sample (lab only): the wordmark heads the poster and the logo's square drum takes the gold block's place. */
export function PosterHero({ slides, logo = false }: { slides: Slide[]; logo?: boolean }) {
  const h = useShow(slides);
  const [kick, setKick] = useState(0);
  if (!h.s) return null;
  const { s, i } = h;
  // Pressing play is an event: the title lines kick once in turn (a beat landing) and the button presses in;
  // the colour wipe, level bars and progress line follow from is-playing. Restarted on every press.
  // Two identical animations alternate (hp-kick1 / hp-kick2) so a new press restarts it.
  const press = () => {
    if (!h.on) setKick((k) => (k % 2) + 1);
    h.play();
  };
  return (
    <header className={`hp${logo ? " hp--logo" : ""}${h.on ? " is-playing" : ""}${kick ? ` hp-kick${kick}` : ""}`}>
      <div className="hp-rule">
        {logo ? <img className="hp-wordmark" src="/brand/squaredrum-horizontal-light.svg" alt="SQUAREDRUM" /> : <span>Squaredrum</span>}
        <span>Eighteen imprints · One house</span>
        <span>
          N° {pad(i + 1)} / {pad(h.n)}
        </span>
      </div>

      <div className="hp-grid">
        <div className="hp-type">
          <BlockTitle lines={["Music", "Without", "Borders"]} />
          <p className="hp-sub">AI-composed. Human-crafted. From Afrobeats to Rock, live around the clock.</p>
          <div className="hp-actions">
            <button className="hp-play" onClick={press} aria-label={`${h.on ? "Pause" : "Play"} ${s.drop}`}>
              <span className="hp-ico">
                <PlayIcon on={h.on} />
                <span className="hp-bars" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
              </span>
              <span>{h.on ? "Playing" : "Play"}</span>
            </button>
            <span className="hp-album">
              <HpProgress active={h.isThis} />
              <b>{h.album}</b>
              <span>{h.on && h.now ? h.now.title : `${s.items.length} songs`}</span>
            </span>
            <span className="hp-arrows">
              <button onClick={() => h.go(i - 1)} aria-label="Previous artist">
                ←
              </button>
              <button onClick={() => h.go(i + 1)} aria-label="Next artist">
                →
              </button>
            </span>
          </div>
        </div>

        <figure className="hp-fig">
          <span className="hp-num" aria-hidden="true">
            {pad(i + 1)}
          </span>
          {logo ? <img className="hp-block hp-mark" src="/brand/squaredrum-icon-metallic.svg" alt="" aria-hidden="true" /> : <span className="hp-block" aria-hidden="true" />}
          <div className="hp-shot">
            {h.last !== null && h.last !== i && slides[h.last] && <img className="hp-under" src={slides[h.last].portrait} alt="" aria-hidden="true" />}
            <div className="hp-layer" key={i}>
              <img src={s.portrait} alt={s.name} fetchPriority="high" />
              {/* The same photo in colour, wiped up over the black-and-white one when the music starts. */}
              <img className="hp-color" src={s.portrait} alt="" aria-hidden="true" />
            </div>
          </div>
          <figcaption>
            <b>{s.name}</b>
            <span>{h.label}</span>
            <span>{h.genre}</span>
          </figcaption>
        </figure>
      </div>

      <ol className="hp-index" aria-label="All artists">
        {slides.map((x, k) => (
          <li key={x.name}>
            <button className={k === i ? "on" : ""} onClick={() => k !== i && h.go(k)}>
              <span>{pad(k + 1)}</span> {x.name}
            </button>
          </li>
        ))}
      </ol>
    </header>
  );
}

/** The rule above the album name, filled in gold as the song plays (only for the artist on screen). */
function HpProgress({ active }: { active: boolean }) {
  const { time, duration } = useProgress();
  const pct = active && duration ? Math.min(1, time / duration) : 0;
  return <span className="hp-progress" style={{ transform: `scaleX(${pct})` }} aria-hidden="true" />;
}

/**
 * Block typography: each line is scaled so it runs the full width of the column, stacked tight, so the title
 * fills one solid rectangle (set in Bagel Fat One). Measured once the font has loaded, and again on resize.
 */
function BlockTitle({ lines }: { lines: string[] }) {
  const box = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth;
      if (!w) return;
      el.querySelectorAll<HTMLElement>("span").forEach((ln) => {
        ln.style.fontSize = "100px";
        const natural = ln.scrollWidth;
        if (natural) ln.style.fontSize = `${(100 * w) / natural}px`;
      });
      el.classList.add("is-set");
    };
    fit();
    document.fonts?.ready.then(fit);
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <h1 className="hp-title" ref={box} aria-label={lines.join(" ")}>
      {lines.map((l) => (
        <span key={l} aria-hidden="true">
          {l}
        </span>
      ))}
    </h1>
  );
}
