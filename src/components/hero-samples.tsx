"use client";

import { type CSSProperties, useEffect, useState } from "react";
import type { Slide } from "./glass-hero";
import { usePlayer } from "./player";

/**
 * Three hero design samples for Robert to compare (Dec 2026, /lab/heroes/…, not linked or indexed). Each uses
 * the live hero's data — every artist with a portrait, rotating, each with a playable lead album — and none of
 * them draws anything over the artist. Rotation holds once the shown artist's album is in the player.
 */
function useShow(slides: Slide[]) {
  const [i, setI] = useState(0);
  const [fading, setFading] = useState(false);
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

  function go(n: number) {
    setFading(true);
    setTimeout(() => {
      setI((n + slides.length) % slides.length);
      setFading(false);
    }, 260);
  }
  const play = () => (isThis ? p.toggle() : s && p.playList(s.items));
  const album = s?.drop.split(" — ")[0] ?? "";
  const [label, genre] = (s?.line ?? "").split(" · ");
  return { i, s, go, fading, on, play, album, label: label ?? "", genre: genre ?? label ?? "", n: slides.length, now: p.current };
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

/* ───────────────────────── A. Swiss poster ───────────────────────── */

export function PosterHero({ slides }: { slides: Slide[] }) {
  const h = useShow(slides);
  if (!h.s) return null;
  const { s, i } = h;
  return (
    <header className={`hp${h.on ? " is-playing" : ""}`}>
      <div className="hp-rule">
        <span>Squaredrum</span>
        <span>Eighteen imprints · One house</span>
        <span>
          N° {pad(i + 1)} / {pad(h.n)}
        </span>
      </div>

      <div className="hp-grid">
        <div className="hp-type">
          <h1 className="hp-title">
            <span>Music</span>
            <span>without</span>
            <span>borders.</span>
          </h1>
          <p className="hp-sub">AI-composed. Human-crafted. From Afrobeats to Rock, live around the clock.</p>
          <div className="hp-actions">
            <button className="hp-play" onClick={h.play} aria-label={`${h.on ? "Pause" : "Play"} ${s.drop}`}>
              <PlayIcon on={h.on} />
              <span>{h.on ? "Playing" : "Play"}</span>
            </button>
            <span className="hp-album">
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
          <span className="hp-block" aria-hidden="true" />
          <div className={`hp-shot${h.fading ? " out" : ""}`} key={i}>
            <img src={s.portrait} alt={s.name} fetchPriority="high" />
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

/* ───────────────────────── B. Hi-fi receiver ───────────────────────── */

export function ReceiverHero({ slides }: { slides: Slide[] }) {
  const h = useShow(slides);
  if (!h.s) return null;
  const { s, i } = h;
  return (
    <header className={`ht${h.on ? " is-playing" : ""}`}>
      <div className="ht-unit">
        <div className="ht-face">
          <div className="ht-brandbar">
            <span className="ht-logo">SQUAREDRUM</span>
            <h1 className="ht-title">Music Without Borders</h1>
            <span className="ht-model">Model SQ-{h.n} · Stereo Receiver</span>
          </div>

          <div className="ht-main">
            <div className="ht-window">
              <div className={`ht-photo${h.fading ? " out" : ""}`} key={i}>
                <img src={s.portrait} alt={s.name} fetchPriority="high" />
              </div>
              <span className="ht-window-label">Channel {pad(i + 1)}</span>
            </div>

            <div className="ht-center">
              <div className="ht-dial" aria-hidden="true">
                <div className="ht-scale" style={{ "--i": i } as CSSProperties}>
                  {slides.map((x, k) => (
                    <span key={x.name} className={k === i ? "on" : ""}>
                      <i>{pad(k + 1)}</i>
                      {x.name}
                    </span>
                  ))}
                </div>
                <span className="ht-needle" />
              </div>

              <div className="ht-vfd" role="status">
                <div className="ht-vfd-top">
                  <span className="ht-amber">● Tuned</span>
                  <span>Stereo</span>
                  <span>
                    CH {pad(i + 1)}/{pad(h.n)}
                  </span>
                </div>
                <div className={`ht-vfd-name${h.fading ? " out" : ""}`}>{s.name}</div>
                <div className="ht-vfd-line">{s.line}</div>
                <div className="ht-vfd-album">
                  <span>▸ {h.on && h.now ? h.now.title : h.album}</span>
                  <em>{h.on ? "Now playing" : `${s.items.length} songs`}</em>
                </div>
              </div>
            </div>

            <div className="ht-side">
              <div className="ht-meters" aria-hidden="true">
                {["L", "R"].map((ch) => (
                  <div className="ht-vu" key={ch}>
                    <svg viewBox="0 0 100 60">
                      <path d="M12 52 A44 44 0 0 1 88 52" className="ht-arc" />
                      <path d="M70 15 A44 44 0 0 1 88 52" className="ht-arc ht-arc-red" />
                      {[-50, -30, -10, 10, 30, 50].map((a) => (
                        <line key={a} x1="50" y1="10" x2="50" y2="17" transform={`rotate(${a} 50 56)`} />
                      ))}
                      <text x="6" y="58">
                        −20
                      </text>
                      <text x="82" y="58">
                        +3
                      </text>
                    </svg>
                    <span className={`ht-vu-needle ht-vu-${ch}`} />
                    <b>VU {ch}</b>
                  </div>
                ))}
              </div>
              <div className="ht-controls">
                <div className="ht-knob-wrap">
                  <span className="ht-knob" style={{ transform: `rotate(${i * 36}deg)` }} aria-hidden="true" />
                  <button className="ht-knob-l" onClick={() => h.go(i - 1)} aria-label="Previous artist" />
                  <button className="ht-knob-r" onClick={() => h.go(i + 1)} aria-label="Next artist" />
                  <span className="ht-cap">◂ Tuning ▸</span>
                </div>
                <div className="ht-power">
                  <button className="ht-play" onClick={h.play} aria-label={`${h.on ? "Pause" : "Play"} ${s.drop}`}>
                    <PlayIcon on={h.on} />
                  </button>
                  <span className="ht-cap">
                    <span className="ht-led" aria-hidden="true" /> {h.on ? "Pause" : "Play"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

/* ───────────────────────── C. Passport ───────────────────────── */

const mrz = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "<")
    .replace(/^<|<$/g, "");
const fill = (t: string) => (t + "<".repeat(44)).slice(0, 44);

export function PassportHero({ slides }: { slides: Slide[] }) {
  const h = useShow(slides);
  const today = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
  if (!h.s) return null;
  const { s, i } = h;
  const [first, ...rest] = s.name.split(" ");
  const line1 = fill(`P<SQD${mrz(rest.join(" ") || first)}<<${rest.length ? mrz(first) : ""}`);
  const line2 = fill(`SQ${pad(i + 1)}${pad(h.n)}<<SQD<${mrz(h.genre)}<<${mrz(h.album)}`);

  return (
    <header className={`hv${h.on ? " is-playing" : ""}`}>
      <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
        <filter id="hv-ink">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="3" />
        </filter>
      </svg>

      <div className="hv-inner">
        <div className="hv-copy">
          <span className="hv-crest">
            <img src="/icon.svg" alt="" />
          </span>
          <span className="hv-issuer">Issued to every voice of the house</span>
          <h1 className="hv-title">
            Music
            <br />
            Without
            <br />
            Borders
          </h1>
          <p className="hv-langs">Passport · Passeport · Pasaporte · Reisepass · Pasipoti</p>
          <p className="hv-sub">Eighteen imprints, one house. Every artist travels on the same passport — from Afrobeats to Rock, live around the clock.</p>
          <div className="hv-actions">
            <button className="hv-play" onClick={h.play} aria-label={`${h.on ? "Pause" : "Play"} ${s.drop}`}>
              <PlayIcon on={h.on} />
              <span>{h.on ? "Now playing" : "Play"}</span>
            </button>
            <span className="hv-pages">
              <button onClick={() => h.go(i - 1)} aria-label="Previous artist">
                ‹
              </button>
              <span>
                {pad(i + 1)} / {pad(h.n)}
              </span>
              <button onClick={() => h.go(i + 1)} aria-label="Next artist">
                ›
              </button>
            </span>
          </div>
        </div>

        <div className="hv-book">
          <div className="hv-page hv-visas" aria-hidden="true">
            <span className="hv-pagehead">Visas · {pad(i + 1)}</span>
            <div className={`hv-stamps${h.fading ? " out" : ""}`} key={i}>
              <span className="hv-stamp hv-s1">
                <small>Admitted</small>
                <b>{h.genre}</b>
                <small suppressHydrationWarning>{today}</small>
              </span>
              <span className="hv-stamp hv-s2">
                <small>Entry · Imprint</small>
                <b>{h.label}</b>
              </span>
              <span className="hv-stamp hv-s3">
                <small>Latest release</small>
                <b>{h.album}</b>
                <small>{s.items.length} songs</small>
              </span>
              {h.on && (
                <span className="hv-stamp hv-s4">
                  <b>Now playing</b>
                </span>
              )}
            </div>
          </div>

          <div className="hv-page hv-data">
            <div className="hv-datahead">
              <span>Passport</span>
              <span>Type P</span>
              <span>Code SQD</span>
              <span>No. SQ{pad(i + 1)}</span>
            </div>
            <div className={`hv-databody${h.fading ? " out" : ""}`} key={i}>
              <div className="hv-photo">
                <img src={s.portrait} alt={s.name} fetchPriority="high" />
              </div>
              <dl>
                <dt>Name / Nom</dt>
                <dd className="hv-name">{s.name}</dd>
                <dt>Label / Maison</dt>
                <dd>{h.label}</dd>
                <dt>Genre</dt>
                <dd>{h.genre}</dd>
                <dt>Latest release</dt>
                <dd>{h.album}</dd>
                <dt>Date of issue</dt>
                <dd suppressHydrationWarning>{today}</dd>
                <dt>Date of expiry</dt>
                <dd>Never</dd>
                <dt>Authority</dt>
                <dd>Squaredrum</dd>
              </dl>
            </div>
            <div className="hv-mrz" aria-hidden="true">
              <span>{line1}</span>
              <span>{line2}</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
