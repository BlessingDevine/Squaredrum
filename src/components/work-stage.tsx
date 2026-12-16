"use client";

import { Arrow } from "./arrow-icon";
import Link from "next/link";
import { type Slide, useShow } from "./poster-hero";
import { HeroImg } from "./stage-hero";
import { useSwipe } from "./use-swipe";
import "./work-page.css";

/**
 * Work with us hero (Dec 2026, after the reference Robert liked): "Let's make noise." over a dark stage, an
 * artist's photo filling the right side with a play pill (name + label) and plain arrows; rotates like the home
 * hero, held while that artist's album plays. Swipe the photo on phones.
 */
export function WorkHero({ slides }: { slides: Slide[] }) {
  const h = useShow(slides);
  const swipe = useSwipe(
    () => h.go(h.i - 1),
    () => h.go(h.i + 1),
  );
  if (!h.s) return null;
  const { s, i } = h;
  return (
    <header className={`wk-hero${h.on ? " is-playing" : ""}`}>
      <div className="wk-photo" aria-hidden="true" {...swipe}>
        {h.last !== null && h.last !== i && slides[h.last] && (
          <HeroImg slide={slides[h.last]} className="wk-under" />
        )}
        <HeroImg key={i} slide={s} className="wk-in" priority />
      </div>
      <div className="wk-copy">
        <h1 className="wk-title">
          Let&apos;s make
          <br />
          <span>noise.</span>
        </h1>
        <p className="wk-lede">
          Bring a Squaredrum AI artist into your next campaign, launch, lesson
          or show. Our team writes the music and creates the visuals with you.
        </p>
        <div className="wk-btns">
          <Link className="wk-btn" href="/contact?topic=Brand%20campaign">
            Start a collaboration <span aria-hidden="true">↗</span>
          </Link>
          <Link className="wk-link" href="/artists">
            Meet the artists
          </Link>
        </div>
      </div>
      <div className="wk-now">
        <button
          className="wk-play"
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
        </button>
        <span className="wk-who">
          {s.slug ? (
            <Link href={`/artists/${s.slug}`}>{s.name}</Link>
          ) : (
            <b>{s.name}</b>
          )}
          <em>{s.line}</em>
        </span>
        <span className="wk-arrows">
          <button onClick={() => h.go(i - 1)} aria-label="Previous artist">
            <Arrow dir="left" />
          </button>
          <button onClick={() => h.go(i + 1)} aria-label="Next artist">
            <Arrow dir="right" />
          </button>
        </span>
      </div>
    </header>
  );
}
