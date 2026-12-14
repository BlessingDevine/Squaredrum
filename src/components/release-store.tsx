"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { foldText } from "@/lib/search";
import type { Row } from "./play";
import { usePlayer } from "./player";

/**
 * /releases as a record store (Robert, Dec 2026: "reduce the endless scrolling just to find music"):
 * one list of every album and series, narrowed by genre, format, "new this month" and a search,
 * sorted newest first, A–Z or by artist, in list or grid view. A series (UK FRSH, Lounge Square…) is
 * one row with its volumes in a menu; its play button starts Vol I. The page's address keeps the
 * choices (?genre=&format=&sort=&view=&new=1&q=), so a filtered view can be shared or reloaded.
 */

export type StoreVolume = { slug: string; title: string; songs: number; cover: string | null };
export type StoreEntry = {
  key: string;
  title: string;
  artist: string;
  artistHref: string | null;
  /** The album the row opens and plays (a series' Vol I). */
  slug: string;
  cover: string | null;
  genre: string;
  imprintSlug: string | null;
  imprintName: string | null;
  compilation: boolean;
  year: string;
  songs: number;
  /** Position in newest-first order (0 = newest). */
  rank: number;
  /** When it reached the catalogue (ISO), for "New this month". */
  added: string;
  /** A series' volumes, in order (Vol I first); empty for a single album. */
  volumes: StoreVolume[];
};
export type StoreGenre = { value: string; genre: string; label: string };
export type StoreState = { genre: string; format: string; sort: string; view: string; fresh: boolean; q: string };

const PAGE = 30;
const MONTH_MS = 31 * 24 * 3600 * 1000;
const albumHref = (slug: string) => `/releases/${slug}`;

/** Whether one of these albums is in the player, and whether it's sounding. */
function useHere(slugs: string[]) {
  const p = usePlayer();
  const cur = p.current?.albumHref;
  const here = !!cur && slugs.some((s) => albumHref(s) === cur);
  return { here, playing: here && p.playing };
}

export function ReleaseStore({
  entries,
  grid,
  genres,
  initial,
  now,
}: {
  entries: StoreEntry[];
  /** The grid view's cards (the site's usual covers and stacks), by entry key. */
  grid: Record<string, ReactNode>;
  genres: StoreGenre[];
  initial: StoreState;
  /** Server time, so "new this month" matches between server and browser. */
  now: number;
}) {
  const [s, setS] = useState(initial);
  const [shown, setShown] = useState(PAGE);
  const set = (patch: Partial<StoreState>) => {
    setS((x) => ({ ...x, ...patch }));
    setShown(PAGE);
  };

  // Keep the choices in the address (defaults left out).
  useEffect(() => {
    const url = new URL(window.location.href);
    for (const k of ["imprint", "kind"]) url.searchParams.delete(k);
    const put = (k: string, v: string, def: string) => (v && v !== def ? url.searchParams.set(k, v) : url.searchParams.delete(k));
    put("genre", s.genre, "");
    put("format", s.format, "all");
    put("sort", s.sort, "newest");
    put("view", s.view, "list");
    put("new", s.fresh ? "1" : "", "");
    put("q", s.q.trim(), "");
    window.history.replaceState(window.history.state, "", url);
  }, [s]);

  const list = useMemo(() => {
    const words = foldText(s.q).split(" ").filter(Boolean);
    const out = entries.filter((e) => {
      if (s.genre && e.imprintSlug !== s.genre) return false;
      if (s.format === "albums" && e.compilation) return false;
      if (s.format === "compilations" && !e.compilation) return false;
      if (s.fresh && now - Date.parse(e.added) > MONTH_MS) return false;
      if (words.length) {
        const have = foldText([e.title, e.artist, e.genre, e.imprintName ?? "", ...e.volumes.map((v) => v.title)].join(" ")).split(" ");
        if (!words.every((w) => have.some((h) => h.startsWith(w)))) return false;
      }
      return true;
    });
    if (s.sort === "az") out.sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true }));
    else if (s.sort === "artist") out.sort((a, b) => a.artist.localeCompare(b.artist) || a.rank - b.rank);
    else out.sort((a, b) => a.rank - b.rank);
    return out;
  }, [entries, s, now]);

  const visible = list.slice(0, shown);
  const filtered = !!(s.genre || s.format !== "all" || s.fresh || s.q.trim());

  return (
    <div className="rs">
      <div className="rs-bar">
        <label className="artist-search rs-search">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <input type="search" placeholder="Search albums, artists, series" value={s.q} onChange={(e) => set({ q: e.target.value })} aria-label="Search releases" />
        </label>
        <div className="rs-filters">
          <Select label="Genre" value={s.genre} on={!!s.genre} onChange={(v) => set({ genre: v })}>
            <option value="">All genres</option>
            {genres.map((g) => (
              <option key={g.value} value={g.value}>
                {g.genre} · {g.label}
              </option>
            ))}
          </Select>
          <Select label="Format" value={s.format} on={s.format !== "all"} onChange={(v) => set({ format: v })}>
            <option value="all">All formats</option>
            <option value="albums">Artist albums</option>
            <option value="compilations">Compilations &amp; series</option>
          </Select>
          <button type="button" className={`chip rs-new${s.fresh ? " on" : ""}`} aria-pressed={s.fresh} onClick={() => set({ fresh: !s.fresh })}>
            New this month
          </button>
          <span className="rs-gap" />
          <Select label="Sort" value={s.sort} on={false} onChange={(v) => set({ sort: v })}>
            <option value="newest">Newest first</option>
            <option value="az">A–Z</option>
            <option value="artist">By artist</option>
          </Select>
          <div className="rs-views" role="group" aria-label="View">
            <button type="button" aria-pressed={s.view === "list"} aria-label="List view" onClick={() => setS((x) => ({ ...x, view: "list" }))}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <button type="button" aria-pressed={s.view === "grid"} aria-label="Grid view" onClick={() => setS((x) => ({ ...x, view: "grid" }))}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="4" y="4" width="7" height="7" />
                <rect x="13" y="4" width="7" height="7" />
                <rect x="4" y="13" width="7" height="7" />
                <rect x="13" y="13" width="7" height="7" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div className="rs-head">
        <h2 className="display">{s.fresh ? "New this month" : filtered ? "Results" : "All releases"}</h2>
        <span className="mono rs-count" aria-live="polite">
          {list.length} {list.length === 1 ? "release" : "releases"}
          {filtered && (
            <button type="button" className="rs-clear" onClick={() => set({ genre: "", format: "all", fresh: false, q: "" })}>
              Clear filters
            </button>
          )}
        </span>
      </div>

      {list.length === 0 && <p className="artist-none mono">Nothing matches. Try another genre, or clear the filters.</p>}

      {s.view === "grid" ? (
        <div className="grid-albums grid-stacks rs-grid">
          {visible.map((e) => (
            <div key={e.key}>{grid[e.key]}</div>
          ))}
        </div>
      ) : (
        <ol className="rs-list">
          {visible.map((e) => (
            <StoreRow key={e.key} e={e} />
          ))}
        </ol>
      )}

      {list.length > shown && (
        <button type="button" className="chip tracklist-more rs-more" onClick={() => setShown((n) => n + PAGE)}>
          Show more · {list.length - shown} left
        </button>
      )}
    </div>
  );
}

function Select({ label, value, on, onChange, children }: { label: string; value: string; on: boolean; onChange: (v: string) => void; children: ReactNode }) {
  return (
    <label className={`rs-select${on ? " on" : ""}`}>
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </label>
  );
}

/** One album or series in the list. */
function StoreRow({ e }: { e: StoreEntry }) {
  const slugs = e.volumes.length ? e.volumes.map((v) => v.slug) : [e.slug];
  const { here, playing } = useHere(slugs);
  return (
    <li className={`rs-row${here ? " is-here" : ""}`}>
      <Link className="rs-cover" href={albumHref(e.slug)} tabIndex={-1} aria-hidden="true">
        {e.cover ? <img src={e.cover} alt="" loading="lazy" /> : <span className="rs-blank">{e.title.slice(0, 1)}</span>}
        {here && <Equalizer playing={playing} />}
      </Link>
      <div className="rs-name">
        <Link href={albumHref(e.slug)}>
          <b>{e.title}</b>
        </Link>
        <span>{e.artistHref ? <Link href={e.artistHref}>{e.artist}</Link> : e.artist}</span>
      </div>
      <div className="rs-meta">
        <span className="mono rs-genre">{e.genre}</span>
        <span className="rs-facts">
          {e.year} · {e.songs} songs
        </span>
      </div>
      <div className="rs-vols">{e.volumes.length > 1 && <Volumes volumes={e.volumes} />}</div>
      <PlayButton slug={e.slug} slugs={slugs} title={e.volumes.length ? e.volumes[0].title : e.title} />
    </li>
  );
}

/** The volumes menu of a series: each volume opens its album page, or plays from here. */
function Volumes({ volumes }: { volumes: StoreVolume[] }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (ev: PointerEvent) => {
      if (!box.current?.contains(ev.target as Node)) setOpen(false);
    };
    const esc = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", off);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", off);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div className="rs-vol" ref={box}>
      <button type="button" className="rs-vol-btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {volumes.length} volumes
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && (
        <ul className="rs-vol-menu">
          {volumes.map((v) => (
            <VolumeItem key={v.slug} v={v} />
          ))}
        </ul>
      )}
    </div>
  );
}

function VolumeItem({ v }: { v: StoreVolume }) {
  const { here, playing } = useHere([v.slug]);
  return (
    <li className={here ? "is-here" : undefined}>
      <Link href={albumHref(v.slug)} className="rs-vol-cover" tabIndex={-1} aria-hidden="true">
        {v.cover && <img src={v.cover} alt="" loading="lazy" />}
        {here && <Equalizer playing={playing} />}
      </Link>
      <Link href={albumHref(v.slug)}>
        <b>{v.title}</b>
        <span className="mono">{v.songs} songs</span>
      </Link>
      <PlayButton slug={v.slug} slugs={[v.slug]} title={v.title} small />
    </li>
  );
}

/** Play the album (a series' Vol I), or pause/resume whichever of `slugs` is playing. */
function PlayButton({ slug, slugs, title, small = false }: { slug: string; slugs: string[]; title: string; small?: boolean }) {
  const p = usePlayer();
  const { here, playing } = useHere(slugs);
  const [busy, setBusy] = useState(false);
  const go = async () => {
    if (here) return p.toggle();
    setBusy(true);
    try {
      const r = await fetch(`/api/album/${slug}`);
      const { items } = (await r.json()) as { items?: Row[] };
      if (items?.length) p.playList(items, 0);
    } finally {
      setBusy(false);
    }
  };
  return (
    <button type="button" className={`rs-play${small ? " rs-play-sm" : ""}`} aria-label={`${playing ? "Pause" : "Play"} ${title}`} aria-busy={busy || undefined} onClick={go}>
      <span className="pp" data-playing={playing || undefined} aria-hidden="true">
        <svg className="pp-play" viewBox="0 0 24 24">
          <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
        </svg>
        <svg className="pp-pause" viewBox="0 0 24 24">
          <rect x="6" y="5" width="4.2" height="14" rx="1.2" />
          <rect x="13.8" y="5" width="4.2" height="14" rx="1.2" />
        </svg>
      </span>
    </button>
  );
}

/** Gold "now playing" bars; still while paused. */
function Equalizer({ playing }: { playing: boolean }) {
  return (
    <span className={`eq${playing ? "" : " eq-still"}`} role="img" aria-label={playing ? "Now playing" : "Paused"}>
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}
