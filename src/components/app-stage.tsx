"use client";

import { useState } from "react";
import { useSwipe } from "./use-swipe";
import "./app-page.css";

/**
 * /app hero phones (Dec 2026, after the reference Robert liked): three GoSquare screens fanned out, the chosen
 * one in front. The tabs below pick the screen; tapping a side phone or swiping does the same. The Radio
 * screen is Robert's own screenshot from the app.
 */
const SHOTS = [
  { key: "player", label: "Player", alt: "Now playing, with the song's Canvas moving behind it" },
  { key: "home", label: "Home", alt: "Home: new releases, recently played and live channels" },
  { key: "album", label: "Album", alt: "An album page" },
  { key: "radio", label: "Radio", alt: "Radio: Musicsquare Radio live and the 24/7 channels" },
] as const;

export function AppPhones() {
  const [on, setOn] = useState(0);
  const n = SHOTS.length;
  const go = (i: number) => setOn(((i % n) + n) % n);
  const swipe = useSwipe(() => go(on - 1), () => go(on + 1));
  // Where each screen sits: 0 front, -1 left, 1 right, 2 tucked behind.
  const place = (i: number) => {
    const d = (((i - on) % n) + n) % n;
    return d === 0 ? "front" : d === 1 ? "right" : d === n - 1 ? "left" : "back";
  };
  return (
    <div className="ap-phones">
      <div className="ap-fan" {...swipe}>
        {SHOTS.map((s, i) => {
          const p = place(i);
          return (
            <button
              key={s.key}
              className={`ap-phone is-${p}`}
              onClick={() => go(i)}
              tabIndex={p === "front" || p === "back" ? -1 : 0}
              aria-label={p === "front" ? s.alt : `Show the ${s.label} screen`}
            >
              <img
                src={`/gosquare/${s.key}-400.jpg`}
                srcSet={`/gosquare/${s.key}-400.jpg 400w, /gosquare/${s.key}-800.jpg 800w`}
                sizes="(max-width:760px) 52vw, 260px"
                alt={p === "front" ? s.alt : ""}
                width={400}
                height={800}
              />
            </button>
          );
        })}
      </div>
      <div className="ap-tabs mono" role="tablist" aria-label="App screens">
        {SHOTS.map((s, i) => (
          <button key={s.key} role="tab" aria-selected={i === on} className={i === on ? "is-on" : ""} onClick={() => go(i)}>
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
