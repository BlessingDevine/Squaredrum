"use client";

import { Arrow } from "./arrow-icon";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import "./imprint-stage.css";
import { useSwipe } from "./use-swipe";
import { useRouter } from "next/navigation";

/**
 * The Imprints page (Dec 2026, after the reference Robert liked): a dark stage with "N imprints. One house." in
 * Anton and one imprint's cover as a record sleeve, the disc sliding out beside it, stepping through every imprint;
 * then the full list as a searchable grid of covers or a compact list.
 */
export type StageImprint = {
  slug: string;
  name: string;
  genre: string;
  cover: string | null;
  big: string | null;
};

export function ImprintStage({ imprints }: { imprints: StageImprint[] }) {
  const n = imprints.length;
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  // Start on a random imprint once in the browser (the server always renders the first, so nothing mismatches).
  useEffect(() => {
    const id = requestAnimationFrame(() => setI(Math.floor(Math.random() * n)));
    return () => cancelAnimationFrame(id);
  }, [n]);
  useEffect(() => {
    if (hold || n < 2) return;
    const t = setTimeout(() => setI((x) => (x + 1) % n), 6000);
    return () => clearTimeout(t);
  }, [i, hold, n]);
  const go = (k: number) => setI(((k % n) + n) % n);
  const swipe = useSwipe(
    () => setI((x) => (x - 1 + n) % n),
    () => setI((x) => (x + 1) % n),
  );
  const imp = imprints[i];
  if (!imp) return null;

  return (
    <header className="is-stage">
      <div className="is-copy">
        <h1 className="is-title">
          {n} imprints.
          <br />
          <span>One house.</span>
        </h1>
        <p className="is-lede">
          Each label has its own artists, its own sound and a live channel on
          Musicsquare Radio.
        </p>
        <a className="is-btn" href="#all-imprints">
          Explore imprints <span aria-hidden="true">↓</span>
        </a>
      </div>

      <div
        className="is-deck"
        onMouseEnter={() => setHold(true)}
        onMouseLeave={() => setHold(false)}
      >
        <Link
          className="is-record"
          href={`/imprints/${imp.slug}`}
          aria-label={imp.name}
          {...swipe}
        >
          <span key={`d${i}`} className="is-disc" aria-hidden="true">
            <img src="/brand/squaredrum-icon-metallic.svg" alt="" />
          </span>
          {/* Solid sleeve (dark until the picture loads) so the disc is only ever seen once it is out of it. */}
          <span key={i} className="is-sleeve">
            {imp.big && <img src={imp.big} alt="" />}
          </span>
        </Link>
        <div className="is-cap">
          <span className="is-name">
            <Link href={`/imprints/${imp.slug}`}>
              {imp.name} <span aria-hidden="true">↗</span>
            </Link>
            <em>{imp.genre}</em>
          </span>
          <span className="is-arrows">
            <button onClick={() => go(i - 1)} aria-label="Previous imprint">
              <Arrow dir="left" />
            </button>
            <button onClick={() => go(i + 1)} aria-label="Next imprint">
              <Arrow dir="right" />
            </button>
          </span>
        </div>
      </div>
    </header>
  );
}

export function ImprintIndex({ imprints }: { imprints: StageImprint[] }) {
  const [q, setQ] = useState("");
  const [list, setList] = useState(false);
  const shown = useMemo(() => {
    const k = q.trim().toLowerCase();
    return k
      ? imprints.filter((m) => `${m.name} ${m.genre}`.toLowerCase().includes(k))
      : imprints;
  }, [q, imprints]);

  return (
    <section className="is-all" id="all-imprints">
      <div className="is-head">
        <h2>
          All imprints<sup>{imprints.length}</sup>
        </h2>
        <div className="is-tools">
          <label className="is-search">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" />
              <path d="M16 16l4.5 4.5" />
            </svg>
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search label or genre"
              aria-label="Search label or genre"
            />
          </label>
          <button
            className={list ? "" : "on"}
            onClick={() => setList(false)}
            aria-label="Show as grid"
            aria-pressed={!list}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="4" y="4" width="7" height="7" rx="1.5" />
              <rect x="13" y="4" width="7" height="7" rx="1.5" />
              <rect x="4" y="13" width="7" height="7" rx="1.5" />
              <rect x="13" y="13" width="7" height="7" rx="1.5" />
            </svg>
          </button>
          <button
            className={list ? "on" : ""}
            onClick={() => setList(true)}
            aria-label="Show as list"
            aria-pressed={list}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </div>

      {shown.length === 0 && (
        <p className="is-none">No imprint matches “{q}”.</p>
      )}
      <div className={list ? "is-list" : "is-grid"}>
        {shown.map((m) => (
          <Link key={m.slug} className="is-item" href={`/imprints/${m.slug}`}>
            <span className="is-art">
              {m.cover ? (
                <img
                  src={list ? `/imprint-logos/${m.slug}.webp` : m.cover}
                  alt=""
                  loading="lazy"
                />
              ) : (
                <span className="is-blank" />
              )}
            </span>
            <span className="is-txt">
              <b>{m.name}</b>
              <em>{m.genre}</em>
            </span>
            <span className="is-go" aria-hidden="true">
              ↗
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/**
 * A single imprint's page opens with the same stage as /imprints: its name in Anton (last word gold), the blurb,
 * its play / channel actions, and its cover as the record sleeve with the disc out; the arrows step to the
 * neighbouring imprints.
 */
export function ImprintHero({
  name,
  genre,
  blurb,
  big,
  prev,
  next,
  children,
}: {
  name: string;
  genre: string;
  blurb: string;
  big: string | null;
  prev: { slug: string; name: string };
  next: { slug: string; name: string };
  children?: React.ReactNode;
}) {
  const router = useRouter();
  const swipe = useSwipe(
    () => router.push(`/imprints/${prev.slug}`),
    () => router.push(`/imprints/${next.slug}`),
  );
  const words = name.split(" ");
  const last = words.pop();
  return (
    <header className="is-stage is-solo">
      <div className="is-copy">
        <Link className="is-back" href="/imprints">
          <span aria-hidden="true">←</span> All imprints
        </Link>
        <h1 className="is-title">
          {words.length > 0 && (
            <>
              {words.join(" ")}
              <br />
            </>
          )}
          <span>{last}.</span>
        </h1>
        <p className="is-lede">{blurb}</p>
        <div className="is-actions">{children}</div>
      </div>

      <div className="is-deck">
        <div className="is-record" {...swipe}>
          <span className="is-disc" aria-hidden="true">
            <img src="/brand/squaredrum-icon-metallic.svg" alt="" />
          </span>
          <span className="is-sleeve">
            {big && <img src={big} alt={`${name} cover`} />}
          </span>
        </div>
        <div className="is-cap">
          <span className="is-name">
            <b>{genre}</b>
          </span>
          <span className="is-arrows">
            <Link
              href={`/imprints/${prev.slug}`}
              aria-label={`Previous imprint: ${prev.name}`}
            >
              <Arrow dir="left" />
            </Link>
            <Link
              href={`/imprints/${next.slug}`}
              aria-label={`Next imprint: ${next.name}`}
            >
              <Arrow dir="right" />
            </Link>
          </span>
        </div>
      </div>
    </header>
  );
}
