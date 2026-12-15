"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import "./artist-stage.css";

/**
 * Top of /artists (Dec 2026, after the reference Robert liked): "Voices of the house." and three slanted photo
 * strips of real artists — a different three on every visit — that widen on hover and open the artist's page.
 * "Surprise me" opens a random artist.
 */
export type StageArtist = { slug: string; name: string; genre: string; photo: string; srcSet: string };

/** The first `k` of a shuffled copy. */
function pick<T>(xs: T[], k: number) {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, k);
}

export function ArtistStage({ artists }: { artists: StageArtist[] }) {
  const router = useRouter();
  // The server renders the first three; the browser swaps in a random three once (no hydration mismatch).
  const [three, setThree] = useState(() => artists.slice(0, 3));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setThree(pick(artists, 3));
      setReady(true);
    });
    return () => cancelAnimationFrame(id);
  }, [artists]);

  const surprise = () => {
    const a = artists[Math.floor(Math.random() * artists.length)];
    if (a) router.push(`/artists/${a.slug}`);
  };

  return (
    <header className="as-hero">
      <div className={`as-stage${ready ? " is-ready" : ""}`}>
        {three.map((a) => (
          <Link key={a.slug} className="as-strip" href={`/artists/${a.slug}`}>
            <img src={a.photo} srcSet={a.srcSet} sizes="(max-width: 740px) 60vw, 44vw" alt="" />
            <span>
              {a.name}
              <small>{a.genre}</small>
            </span>
          </Link>
        ))}
      </div>
      <div className="as-story">
        <h1 className="as-title">
          Voices of
          <br />
          <span>the house.</span>
        </h1>
        <div className="as-actions">
          <button type="button" className="as-btn as-gold" onClick={surprise}>
            <svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" aria-hidden="true">
              <path d="M2 6h3c6 0 8 12 14 12h3m-4-4 4 4-4 4M2 18h3c2 0 3-1 5-4m4-5c2-3 3-3 5-3h3m-4-4 4 4-4 4" />
            </svg>
            Surprise me
          </button>
          <a className="as-btn" href="#all-artists">
            Browse artists <span aria-hidden="true">↓</span>
          </a>
        </div>
      </div>
    </header>
  );
}
