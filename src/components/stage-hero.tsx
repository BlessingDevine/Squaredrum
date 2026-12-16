"use client";

import { Arrow } from "./arrow-icon";
import Link from "next/link";
import { useMemo } from "react";
import { type Slide, useShow } from "./poster-hero";
import { usePlayer, useProgress } from "./player";
import { heroSrcSet } from "@/lib/hero-photos";
import "./stage-hero.css";
import { useSwipe } from "./use-swipe";

/**
 * "Stage" hero sample (Dec 2026, after a reference Robert liked): dark stage, the title set huge in Anton with
 * BORDERS in gold, the featured artist's photo filling the right half, and a player strip along the foot
 * (album cover, song, waveform, counter, arrows). Same rotation as the live hero: every artist with a portrait,
 * 7 s each, held once the shown artist's album is playing.
 */
const pad = (n: number) => String(n).padStart(2, "0");
const clock = (s: number) => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;

export function StageHero({ slides }: { slides: Slide[] }) {
  const h = useShow(slides);
  const swipe = useSwipe(
    () => h.go(h.i - 1),
    () => h.go(h.i + 1),
  );
  if (!h.s) return null;
  const { s, i } = h;
  const song = h.isThis && h.now ? h.now : s.items[0];
  return (
    <header className={`sg${h.on ? " is-playing" : ""}`}>
      <div className="sg-photo" aria-hidden="true" {...swipe}>
        {h.last !== null && h.last !== i && slides[h.last] && (
          <HeroImg slide={slides[h.last]} className="sg-under" />
        )}
        <HeroImg key={i} slide={s} className="sg-in" priority />
      </div>

      <div className="sg-main">
        <div className="sg-copy">
          <h1 className="sg-title">
            Music
            <br />
            Without
            <br />
            <span>Borders</span>
          </h1>
          <p className="sg-sub">AI-composed. Human-crafted.</p>
          <div className="sg-btns">
            <button
              className="sg-play"
              onClick={h.play}
              aria-label={`${h.on ? "Pause" : "Play"} ${s.drop}`}
            >
              {h.on ? (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="6" y="5" width="4" height="14" rx="1" />
                  <rect x="14" y="5" width="4" height="14" rx="1" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 5.5v13l11-6.5z" />
                </svg>
              )}
              {h.on ? "Pause" : "Play album"}
            </button>
            <Link className="sg-ghost" href="/artists">
              Explore artists <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>

        <div className="sg-feature">
          {s.items[0]?.artistHref ? (
            <Link href={s.items[0].artistHref}>{s.name}</Link>
          ) : (
            <span>{s.name}</span>
          )}
          <em>{s.line}</em>
          {/* Phones: plain arrows right under the label line (the bar's round ones are hidden there). */}
          <span className="sg-step">
            <button onClick={() => h.go(i - 1)} aria-label="Previous artist">
              <Arrow dir="left" />
            </button>
            <button onClick={() => h.go(i + 1)} aria-label="Next artist">
              <Arrow dir="right" />
            </button>
          </span>
        </div>
      </div>

      <div className="sg-bar">
        <div className="sg-now">
          {song?.cover ? (
            <img src={song.cover} alt="" />
          ) : (
            <span className="sg-cover-empty" />
          )}
          <span>
            <b>{song?.title}</b>
            <span>{h.album}</span>
          </span>
        </div>
        <Wave id={song?.id ?? s.name} active={h.isThis} />
        <div className="sg-arrows">
          <button onClick={() => h.go(i - 1)} aria-label="Previous artist">
            <Arrow dir="left" />
          </button>
          <button onClick={() => h.go(i + 1)} aria-label="Next artist">
            <Arrow dir="right" />
          </button>
        </div>
      </div>
    </header>
  );
}

/** The artist photo at full quality: the large hero copy where one exists (the browser picks 828/1200/1920px). */
export function HeroImg({
  slide,
  className,
  priority,
}: {
  slide: Slide;
  className: string;
  priority?: boolean;
}) {
  const { src, srcSet } = heroSrcSet(slide.slug ?? "", slide.portrait);
  return (
    <img
      className={className}
      src={src}
      srcSet={srcSet}
      sizes="(max-width: 760px) 100vw, 58vw"
      alt=""
      decoding="async"
      fetchPriority={priority ? "high" : undefined}
    />
  );
}

/** A waveform drawn from the song id (the same song always gets the same shape), filled in gold as it plays. */
function Wave({ id, active }: { id: string; active: boolean }) {
  const { time, duration } = useProgress();
  const { audio } = usePlayer();
  const bars = useMemo(() => {
    let x = 0;
    for (const ch of id) x = (x * 31 + ch.charCodeAt(0)) >>> 0;
    return Array.from({ length: 110 }, (_, k) => {
      x = (x * 1103515245 + 12345) >>> 0;
      const r = (x >>> 8) / 0xffffff;
      const swell = 0.55 + 0.45 * Math.sin((k / 110) * Math.PI * 3);
      return Math.max(0.12, Math.min(1, r * swell + 0.1));
    });
  }, [id]);
  const pct = active && duration ? time / duration : 0;
  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = audio();
    if (!active || !el || !duration) return;
    const r = e.currentTarget.getBoundingClientRect();
    el.currentTime = ((e.clientX - r.left) / r.width) * duration;
  };
  return (
    <div className="sg-wave">
      <span>{clock(active ? time : 0)}</span>
      <div className="sg-bars" onClick={seek} role="presentation">
        {bars.map((b, k) => (
          <i
            key={k}
            className={k / bars.length < pct ? "on" : ""}
            style={{ height: `${Math.round(b * 1000) / 10}%` }}
          />
        ))}
      </div>
      <span>{active && duration ? clock(duration) : "--:--"}</span>
    </div>
  );
}
