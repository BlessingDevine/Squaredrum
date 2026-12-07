"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { type PlayItem, usePlayer } from "./player";

export type Slide = {
  name: string;
  line: string;
  portrait: string;
  drop: string;
  items: PlayItem[];
};

/**
 * The home hero (glass version, live since Dec 2026; Robert: "do not cover the artists, use block typography, add a
 * 3D parallax effect"). Rotates through every artist with a portrait (see heroSlides / HERO_ALBUMS).
 *
 * Depth, back to front: a colour field blown up from the artist's own portrait → a frosted glass pane cut on the
 * drumstick diagonal, holding the title as one justified block of type and the console → the artist, clear and
 * whole beside the pane (nothing is ever drawn over them). The layers sit at different depths and drift against
 * each other with the pointer (computers) and with scrolling (everywhere), so the hero reads in 3D.
 *
 * Only the console uses a live backdrop blur; the pane is a pre-blurred copy (painted once), so phones stay smooth
 * while music plays. Reduced motion turns the parallax off.
 */
export function GlassHero({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const [fading, setFading] = useState(false);
  const p = usePlayer();
  const s = slides[i];
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (slides.length < 2) return;
    const t = setTimeout(() => go(i + 1), 7000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, slides.length]);

  useEffect(() => {
    const next = slides[(i + 1) % slides.length];
    if (next) new Image().src = next.portrait;
  }, [i, slides]);

  // 3D parallax: pointer position (−1…1) and scroll progress through the hero (0…1) as CSS variables; the layers
  // turn them into depth. Eased toward the target each frame so the motion is soft, and idle when nothing moves.
  useEffect(() => {
    const el = root.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const target = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };
    let raf = 0;
    const tick = () => {
      now.x += (target.x - now.x) * 0.08;
      now.y += (target.y - now.y) * 0.08;
      el.style.setProperty("--mx", now.x.toFixed(4));
      el.style.setProperty("--my", now.y.toFixed(4));
      raf = Math.abs(target.x - now.x) + Math.abs(target.y - now.y) > 0.001 ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      target.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      target.y = ((e.clientY - r.top) / r.height) * 2 - 1;
      kick();
    };
    const leave = () => {
      target.x = 0;
      target.y = 0;
      kick();
    };
    const scroll = () => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--sy", Math.min(1, Math.max(0, -r.top / r.height)).toFixed(4));
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    addEventListener("scroll", scroll, { passive: true });
    scroll();
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      removeEventListener("scroll", scroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  function go(n: number) {
    setFading(true);
    setTimeout(() => {
      setI((n + slides.length) % slides.length);
      setFading(false);
    }, 280);
  }

  if (!s) return null;
  const isThis = !!p.current && s.items.some((x) => x.id === p.current!.id);
  const on = isThis && p.playing;
  const [album] = s.drop.split(" — ");
  const fade = fading ? " fade" : "";

  return (
    <header className={`gh${on ? " is-playing" : ""}`} ref={root}>
      <div className="gh-depth">
        <div className="gh-far" aria-hidden="true">
          <img src={s.portrait} alt="" className={`gh-field${fade}`} />
        </div>

        <div className="gh-pane">
          <div className="gh-frost" aria-hidden="true">
            <img src={s.portrait} alt="" className={`gh-field${fade}`} />
          </div>
          <span className="gh-milk" aria-hidden="true" />
          <svg className="gh-edge gh-edge-d" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <line className="gh-edge-glow" x1="100" y1="0" x2="78" y2="100" />
            <line x1="100" y1="0" x2="78" y2="100" />
          </svg>
          <svg className="gh-edge gh-edge-m" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <line className="gh-edge-glow" x1="0" y1="6" x2="100" y2="0" />
            <line x1="0" y1="6" x2="100" y2="0" />
          </svg>

          <div className="gh-copy">
            <h1 className="gh-block">
              <BlockLines lines={["Music", "Without", "Borders"]} />
            </h1>
            <p className="gh-sub">
              AI-composed. <b>Human-crafted.</b> Eighteen imprints, one house — from Afrobeats to Rock, live around the clock.
            </p>

            <section className="gh-console" aria-label="New drop">
              <div className="gh-top">
                <span className="display gh-tag">
                  <span>New</span> Drop
                </span>
                <span className="mono gh-count">
                  {String(i + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
                </span>
              </div>
              <h2 className="gh-name" key={s.name}>
                <BlockLines lines={[s.name]} max={84} />
              </h2>
              <span className="mono gh-line">{s.line}</span>
              <div className="gh-row">
                <button className="gh-play" onClick={() => (isThis ? p.toggle() : p.playList(s.items))} aria-label={`${on ? "Pause" : "Play"} ${s.drop}`}>
                  {on ? (
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <rect x="6" y="5" width="4" height="14" rx="1" />
                      <rect x="14" y="5" width="4" height="14" rx="1" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M8 5.5v13l11-6.5z" />
                    </svg>
                  )}
                </button>
                <span className="gh-album">
                  <b>{album}</b>
                  <span className="mono">{on ? "Now playing" : `${s.items.length} songs`}</span>
                </span>
                <span className="gh-eq" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                <span className="gh-arrows">
                  <button onClick={() => go(i - 1)} aria-label="Previous artist">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M15 5l-7 7 7 7" />
                    </svg>
                  </button>
                  <button onClick={() => go(i + 1)} aria-label="Next artist">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </span>
              </div>
              <span className="gh-timer" key={i} aria-hidden="true" />
            </section>
          </div>
        </div>

        {/* The artist: clear, whole, in front of everything and covered by nothing. */}
        <div className="gh-artist">
          <img src={s.portrait} alt={s.name} className={`gh-shot${fade}`} fetchPriority="high" />
        </div>
      </div>

    </header>
  );
}

/**
 * Block typography: every line is scaled so all lines are exactly as wide as the block, stacked tight, like
 * letterpress set to a measure. Measured in the browser once the display font has loaded, and again on resize.
 */
function BlockLines({ lines, max = Infinity }: { lines: string[]; max?: number }) {
  const box = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth;
      if (!w) return;
      el.querySelectorAll<HTMLElement>(".gh-bl").forEach((ln) => {
        ln.style.fontSize = "100px";
        const natural = ln.scrollWidth;
        if (natural) ln.style.fontSize = `${Math.min(max, (100 * w) / natural)}px`;
      });
      el.classList.add("is-set");
    };
    fit();
    document.fonts?.ready.then(fit);
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [lines.join("|"), max]);
  return (
    <span className="gh-blk" ref={box}>
      {lines.map((l) => (
        <span className="gh-bl display" key={l}>
          {l}
        </span>
      ))}
    </span>
  );
}
