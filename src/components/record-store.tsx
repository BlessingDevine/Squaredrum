"use client";

import Link from "next/link";
import { type MouseEvent, type ReactNode, createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { type Row, TrackList } from "./play";
import { usePlayer } from "./player";

/**
 * The Releases page as a record store (Robert, Dec 2026: "a premium digital record store; the home page is
 * the cinematic one, Releases is for finding and enjoying music"):
 * - each cover has a play button that turns into pause, and an album that's playing shows a gold equalizer;
 * - tapping an album slides its tracklist in from the side (a sheet from the bottom on phones), so browsing
 *   carries on underneath while the bottom player keeps playing;
 * - tapping a collection slides in its albums, and each one unfolds its tracklist with a soft spring.
 * Links still lead to the album pages without JavaScript, or with a modifier key (new tab).
 */

export type StoreAlbum = {
  slug: string;
  title: string;
  artist: string;
  artistHref: string | null;
  cover: string | null;
  label: string | null;
  year: string;
  songs: number;
  durationMs: number;
};
export type StoreCollection = { title: string; albums: StoreAlbum[]; more?: { href: string; label: string } };

type Open = { kind: "album"; album: StoreAlbum } | { kind: "collection"; collection: StoreCollection };

type Store = {
  open: (o: Open, from: HTMLElement) => void;
  /** The album's songs (from /api/album), loaded once per visit. */
  tracks: (slug: string) => Promise<Row[]>;
  /** Play the album, or pause/resume it when it's the one playing. */
  playAlbum: (slug: string) => Promise<void>;
};

const Ctx = createContext<Store | null>(null);
const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error("record store component outside <RecordStore>");
  return s;
};

const albumHref = (slug: string) => `/releases/${slug}`;

/** Whether one of these albums is the one in the player, and whether it's sounding. */
function useAlbumState(slugs: string[]) {
  const p = usePlayer();
  const here = !!p.current?.albumHref && slugs.some((s) => albumHref(s) === p.current!.albumHref);
  return { here, playing: here && p.playing };
}

const fmtTotal = (ms: number) => {
  const m = Math.round(ms / 60000);
  return m >= 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : `${m} min`;
};

/** The page wrapper: holds the panel and the song cache. */
export function RecordStore({ children }: { children: ReactNode }) {
  const p = usePlayer();
  const cache = useRef(new Map<string, Promise<Row[]>>());
  const [shown, setShown] = useState<Open | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const opener = useRef<HTMLElement | null>(null);

  const tracks = useCallback((slug: string) => {
    let t = cache.current.get(slug);
    if (!t) {
      t = fetch(`/api/album/${slug}`)
        .then((r) => r.json() as Promise<{ items?: Row[] }>)
        .then((j) => j.items ?? []);
      t.catch(() => cache.current.delete(slug));
      cache.current.set(slug, t);
    }
    return t;
  }, []);

  const playAlbum = useCallback(
    async (slug: string) => {
      if (p.current?.albumHref === albumHref(slug)) return p.toggle();
      const rows = await tracks(slug);
      if (rows.length) p.playList(rows, 0);
    },
    [p, tracks],
  );

  const open = useCallback((o: Open, from: HTMLElement) => {
    opener.current = from;
    setShown(o);
    setIsOpen(true);
  }, []);
  const close = useCallback(() => {
    setIsOpen(false);
    opener.current?.focus({ preventScroll: true });
  }, []);

  return (
    <Ctx value={{ open, tracks, playAlbum }}>
      {children}
      <StorePanel shown={shown} isOpen={isOpen} onClose={close} />
    </Ctx>
  );
}

/** Play ↔ pause, one icon easing into the other. */
export function PlayPauseIcon({ playing }: { playing: boolean }) {
  return (
    <span className="pp" data-playing={playing || undefined} aria-hidden="true">
      <svg className="pp-play" viewBox="0 0 24 24">
        <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
      </svg>
      <svg className="pp-pause" viewBox="0 0 24 24">
        <rect x="6" y="5" width="4.2" height="14" rx="1.2" />
        <rect x="13.8" y="5" width="4.2" height="14" rx="1.2" />
      </svg>
    </span>
  );
}

/** The gold "now playing" bars; they stand still while paused. */
export function Equalizer({ playing }: { playing: boolean }) {
  return (
    <span className={`eq${playing ? "" : " eq-still"}`} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

function PlayButton({ slug, title, className = "store-play" }: { slug: string; title: string; className?: string }) {
  const store = useStore();
  const { playing } = useAlbumState([slug]);
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={className}
      aria-label={`${playing ? "Pause" : "Play"} ${title}`}
      aria-busy={busy || undefined}
      onClick={async (e) => {
        e.stopPropagation();
        setBusy(true);
        try {
          await store.playAlbum(slug);
        } finally {
          setBusy(false);
        }
      }}>
      <PlayPauseIcon playing={playing} />
    </button>
  );
}

const plainClick = (e: MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0);

/** One album on the shelf: the server-drawn cover and names, with the play button, equalizer and panel added. */
export function StoreCard({ album, children }: { album: StoreAlbum; children: ReactNode }) {
  const store = useStore();
  const { here, playing } = useAlbumState([album.slug]);
  return (
    <div className={`rel store-card${here ? " is-here" : ""}`}>
      <a
        href={albumHref(album.slug)}
        aria-haspopup="dialog"
        onClick={(e) => {
          if (!plainClick(e)) return;
          e.preventDefault();
          store.open({ kind: "album", album }, e.currentTarget);
        }}>
        {children}
      </a>
      {here && <Equalizer playing={playing} />}
      {here && <span className="sr-only">{playing ? "Now playing" : "Paused"}</span>}
      <PlayButton slug={album.slug} title={album.title} />
    </div>
  );
}

/** A collection or an artist's albums as one stack; it opens their list in the panel. */
export function StoreStack({ collection, children }: { collection: StoreCollection; children: ReactNode }) {
  const store = useStore();
  const { here, playing } = useAlbumState(collection.albums.map((a) => a.slug));
  return (
    <div className={`rel rel-stack store-card${here ? " is-here" : ""}`}>
      <a
        href={albumHref(collection.albums[0].slug)}
        aria-haspopup="dialog"
        onClick={(e) => {
          if (!plainClick(e)) return;
          e.preventDefault();
          store.open({ kind: "collection", collection }, e.currentTarget);
        }}>
        {children}
      </a>
      {here && <Equalizer playing={playing} />}
    </div>
  );
}

function AlbumTracks({ slug }: { slug: string }) {
  const store = useStore();
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => {
    let live = true;
    store.tracks(slug).then(
      (r) => live && setRows(r),
      () => live && setRows([]),
    );
    return () => {
      live = false;
    };
  }, [slug, store]);
  if (!rows) return <p className="store-loading mono">Loading songs…</p>;
  if (!rows.length) return <p className="store-loading mono">Couldn&rsquo;t load the songs. Try the album page.</p>;
  return <TrackList rows={rows} showCover={false} showAlbum={false} />;
}

function PlayWide({ slug, title }: { slug: string; title: string }) {
  const store = useStore();
  const { playing } = useAlbumState([slug]);
  return (
    <button type="button" className="btn btn-gold store-play-wide" aria-label={`${playing ? "Pause" : "Play"} ${title}`} onClick={() => store.playAlbum(slug)}>
      <PlayPauseIcon playing={playing} />
      <span>{playing ? "Pause" : "Play"}</span>
    </button>
  );
}

function AlbumHead({ album }: { album: StoreAlbum }) {
  return (
    <div className="store-head">
      {album.cover ? <img src={album.cover} alt="" /> : <span className="store-head-blank" />}
      <div>
        {album.label && <div className="eyebrow mono">{album.label}</div>}
        <h2 id="store-title">{album.title}</h2>
        <p>{album.artistHref ? <Link href={album.artistHref}>{album.artist}</Link> : album.artist}</p>
        <p className="mono store-meta">
          {[album.year, `${album.songs} songs`, album.durationMs ? fmtTotal(album.durationMs) : null].filter(Boolean).join(" · ")}
        </p>
        <div className="store-actions">
          <PlayWide slug={album.slug} title={album.title} />
          <Link className="chip" href={albumHref(album.slug)}>
            Album page →
          </Link>
        </div>
      </div>
    </div>
  );
}

/** One album in a collection's list: a row that unfolds its tracklist. */
function FoldAlbum({ album, open, onToggle }: { album: StoreAlbum; open: boolean; onToggle: () => void }) {
  const { here, playing } = useAlbumState([album.slug]);
  // The songs stay mounted after the first unfold, so folding back up animates instead of snapping.
  const [seen, setSeen] = useState(open);
  if (open && !seen) setSeen(true);
  return (
    <li className={`fold${open ? " is-open" : ""}${here ? " is-here" : ""}`}>
      <div className="fold-row">
        <button type="button" className="fold-head" aria-expanded={open} onClick={onToggle}>
          <span className="fold-cover">
            {album.cover ? <img src={album.cover} alt="" loading="lazy" /> : <span className="store-head-blank" />}
            {here && <Equalizer playing={playing} />}
          </span>
          <span className="fold-text">
            <b>{album.title}</b>
            <span className="mono">
              {album.songs} songs{album.year ? ` · ${album.year}` : ""}
            </span>
          </span>
          <svg className="fold-chev" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
        <PlayButton slug={album.slug} title={album.title} className="store-play store-play-sm" />
      </div>
      <div className="fold-body" inert={!open}>
        <div>
          {seen && (
            <>
              <AlbumTracks slug={album.slug} />
              <Link className="fold-link mono" href={albumHref(album.slug)}>
                Album page →
              </Link>
            </>
          )}
        </div>
      </div>
    </li>
  );
}

function CollectionView({ collection }: { collection: StoreCollection }) {
  const p = usePlayer();
  // The album that's playing starts unfolded, if it's in here.
  const playingSlug = collection.albums.find((a) => albumHref(a.slug) === p.current?.albumHref)?.slug ?? null;
  const [unfolded, setUnfolded] = useState<string | null>(playingSlug);
  return (
    <>
      <div className="store-head store-head-col">
        <div>
          <div className="eyebrow mono">{collection.albums.length} albums</div>
          <h2 id="store-title">{collection.title}</h2>
          {collection.more && (
            <Link className="chip" href={collection.more.href}>
              {collection.more.label} →
            </Link>
          )}
        </div>
      </div>
      <ul className="folds">
        {collection.albums.map((a) => (
          <FoldAlbum key={a.slug} album={a} open={unfolded === a.slug} onToggle={() => setUnfolded((u) => (u === a.slug ? null : a.slug))} />
        ))}
      </ul>
    </>
  );
}

function StorePanel({ shown, isOpen, onClose }: { shown: Open | null; isOpen: boolean; onClose: () => void }) {
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    closeBtn.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const html = document.documentElement;
    const was = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      html.style.overflow = was;
    };
  }, [isOpen, onClose]);

  const key = shown ? (shown.kind === "album" ? `a:${shown.album.slug}` : `c:${shown.collection.title}`) : "";
  return (
    <div className={`store-layer${isOpen ? " is-open" : ""}`} inert={!isOpen}>
      <div className="store-backdrop" onClick={onClose} />
      <div className="store-panel" role="dialog" aria-modal="true" aria-labelledby="store-title">
        <span className="store-grab" aria-hidden="true" />
        <button ref={closeBtn} type="button" className="store-x" aria-label="Close" onClick={onClose}>
          ×
        </button>
        {/* A new album or collection gets a fresh scroll position and fold state. */}
        <div className="store-scroll" key={key}>
          {shown?.kind === "album" && (
            <>
              <AlbumHead album={shown.album} />
              <AlbumTracks slug={shown.album.slug} />
            </>
          )}
          {shown?.kind === "collection" && <CollectionView collection={shown.collection} />}
        </div>
      </div>
    </div>
  );
}
