"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { SearchResults } from "@/lib/site-search";
import { TrackList } from "./play";

/**
 * The /search page's box and results: artists, songs, albums and genres from one query.
 * Results come from /api/search (lib/search.ts does the matching, the same code as the GoSquare app).
 * The query is kept in the address (?q=), so a search can be shared or reloaded.
 */
export function SiteSearch({
  initialQuery,
  initial,
  imprints,
}: {
  initialQuery: string;
  initial: SearchResults | null;
  imprints: { slug: string; name: string; genre: string }[];
}) {
  const [q, setQ] = useState(initialQuery);
  // The last answer from the server, and the query it was for.
  const [got, setGot] = useState({ q: initialQuery.trim(), r: initial });
  const query = q.trim();
  const results = query.length < 2 ? null : got.r;
  const loading = query.length >= 2 && got.q !== query;

  useEffect(() => {
    const url = new URL(window.location.href);
    if (query) url.searchParams.set("q", query);
    else url.searchParams.delete("q");
    window.history.replaceState(null, "", url);
    if (query.length < 2 || got.q === query) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: ctl.signal })
        .then((r) => r.json() as Promise<SearchResults>)
        .then((r) => setGot({ q: query, r }))
        .catch(() => {});
    }, 150);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [query, got.q]);

  const empty = results && !results.artists.length && !results.songs.length && !results.albums.length && !results.genres.length;

  return (
    <div className={loading ? "srch-busy" : undefined}>
      <label className="artist-search srch-box">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-4-4" />
        </svg>
        <input
          type="search"
          placeholder="Artists, songs, albums, genres"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search Squaredrum"
          autoFocus
          autoComplete="off"
          spellCheck={false}
        />
      </label>

      {!results && (
        <div className="srch-group">
          <h2 className="mono srch-h">Browse by genre</h2>
          <div className="srch-chips">
            {imprints.map((i) => (
              <Link key={i.slug} href={`/imprints/${i.slug}`} className="chip">
                {i.genre} <span className="srch-chip-sub">· {i.name}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {empty && <p className="artist-none mono">No results for “{q.trim()}”. Check the spelling, or try an artist or album name.</p>}

      {results && results.artists.length > 0 && (
        <div className="srch-group">
          <h2 className="mono srch-h">Artists</h2>
          <div className="srch-artists">
            {results.artists.map((a) => (
              <Link key={a.slug} href={`/artists/${a.slug}`} className="srch-artist">
                {a.image ? <img src={a.image} alt="" loading="lazy" /> : <span className="srch-ph" />}
                <b>{a.name}</b>
                <span>{a.line}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {results && results.songs.length > 0 && (
        <div className="srch-group">
          <h2 className="mono srch-h">Songs</h2>
          <TrackList rows={results.songs} fold={10} />
        </div>
      )}

      {results && results.albums.length > 0 && (
        <div className="srch-group">
          <h2 className="mono srch-h">Albums</h2>
          <div className="srch-albums">
            {results.albums.map((a) => (
              <Link key={a.slug} href={`/releases/${a.slug}`} className="srch-album">
                {a.cover ? <img src={a.cover} alt="" loading="lazy" /> : <span className="srch-ph" />}
                <b>{a.title}</b>
                <span>{a.artist}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {results && results.genres.length > 0 && (
        <div className="srch-group">
          <h2 className="mono srch-h">Genres</h2>
          <div className="srch-chips">
            {results.genres.map((g) => (
              <Link key={g.genre} href={`/imprints/${g.imprintSlug}`} className="chip">
                {g.genre} <span className="srch-chip-sub">· {g.imprintName}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
