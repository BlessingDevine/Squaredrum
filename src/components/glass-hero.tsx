"use client";

import { useEffect, useState } from "react";
import type { Slide } from "./hero";
import { usePlayer } from "./player";

/**
 * Glass version of the home hero (preview at /lab/hero, Dec 2026). The drumstick diagonal still cuts the page,
 * but instead of colour against black and white it is clear against frosted glass: the artist stands in full
 * colour on one side and is seen through a milky pane on the other, over a colour field made from their own
 * portrait. Titles are set in the block display face. One glass console carries the drop, the artist and the
 * controls.
 *
 * Phones: the frosted half is a pre-blurred copy (a filter on still images, painted once), and the only live
 * backdrop blur is under the small console, so nothing heavy runs while music plays.
 */
export function GlassHero({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const [fading, setFading] = useState(false);
  const p = usePlayer();
  const s = slides[i];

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

  // The scene, drawn twice: clear, and inside the pane (where the whole layer is frosted at once).
  const scene = (
    <>
      <img src={s.portrait} alt="" className={`gh-field${fade}`} aria-hidden="true" />
      <img src={s.portrait} alt="" className={`gh-shot${fade}`} aria-hidden="true" />
    </>
  );

  return (
    <header className={`gh${on ? " is-playing" : ""}`}>
      <div className="gh-scene">{scene}</div>
      <div className="gh-pane" aria-hidden="true">
        <div className="gh-frost">{scene}</div>
        <span className="gh-milk" />
      </div>
      <svg className="gh-edge gh-edge-d" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <line className="gh-edge-glow" x1="58" y1="0" x2="46" y2="100" />
        <line x1="58" y1="0" x2="46" y2="100" />
      </svg>
      <svg className="gh-edge gh-edge-m" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <line className="gh-edge-glow" x1="0" y1="60" x2="100" y2="46" />
        <line x1="0" y1="60" x2="100" y2="46" />
      </svg>

      <h1 className="display gh-h1">
        Music<span className="sr-only"> Without Borders</span>
      </h1>
      <p className="gh-sub">
        AI-composed. <b>Human-crafted.</b> Eighteen imprints, one house — from Afrobeats to Rock, live around the clock.
      </p>
      <div className="display gh-h2" aria-hidden="true">
        Without
        <br />
        Borders
      </div>

      <section className="gh-console" aria-label="New drop">
        <div className="gh-top">
          <span className="display gh-tag">
            <span>New</span> Drop
          </span>
          <span className="mono gh-count">
            {String(i + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
          </span>
        </div>
        <h2 className="display gh-name" key={s.name}>
          {s.name}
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

      <div className="gh-note mono">
        Scroll ↓
        <br />
        est. Squaredrum LLC
      </div>
    </header>
  );
}
