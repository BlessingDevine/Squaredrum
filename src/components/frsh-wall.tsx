"use client";

import Link from "next/link";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { type PlayItem, usePlayer } from "./player";

/** One FRSH volume, as a spine on the shelf and a record on the wall. */
export type WallRecord = {
  slug: string;
  series: string;
  vol: string;
  line: string;
  songs: number;
  /** Wall size (600) and spine/label size (300). */
  cover: string;
  small: string;
};

/**
 * Home "The FRSH Series" as a listening room (Robert, Dec 2026): every volume stands on a shelf as a spine
 * cut from its own cover, and pulling one off hangs it on the wall beside a turntable record that spins and
 * plays it. The albums' songs are fetched once the section comes near, so a tap can start the music inside
 * the tap itself (iPhone Safari refuses play() after a wait).
 */
/** The brass plate under a series: its genre ("Afrobeats", "Dancehall"), with the edition when a genre has two ("R&B Ladies"). */
const plateName = (r: WallRecord) => {
  if (/\sSquare$/.test(r.series)) return r.series.replace(/\s+Square$/, "");
  const edition = r.series.match(/FRSH\s+(.+?)(?:\s+Edition)?$/)?.[1];
  const genre = r.series.split(/\s+FRSH\b/)[0] === "Afro" ? r.line : r.series.split(/\s+FRSH\b/)[0];
  return edition ? `${genre} ${edition}` : genre;
};
/** Spine lettering: "R&B FRSH Ladies Edition" → "R&B Ladies"; "Lounge Square" → "Lounge". */
const spineName = (series: string) => series.replace(/\s+Edition\b/, "").replace(/\s+Square$/, "").replace(/\s*FRSH\s*/, " ").trim();

export function FrshWall({ records }: { records: WallRecord[] }) {
  const p = usePlayer();
  const [pick, setPick] = useState(0);
  const [swap, setSwap] = useState(0);
  const lists = useRef(new Map<string, PlayItem[]>());
  const root = useRef<HTMLDivElement>(null);

  // A different record on the wall each visit, like the stacks.
  useEffect(() => setPick(Math.floor(Math.random() * records.length)), [records.length]);

  const load = useCallback(async (slug: string) => {
    const have = lists.current.get(slug);
    if (have) return have;
    const r = await fetch(`/api/album/${slug}`);
    const { items } = (await r.json()) as { items: PlayItem[] };
    lists.current.set(slug, items ?? []);
    return items ?? [];
  }, []);

  // Fetch every volume's songs when the room scrolls near (small, cached responses).
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        io.disconnect();
        records.forEach((r) => load(r.slug).catch(() => {}));
      },
      { rootMargin: "600px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [records, load]);

  const rec = records[pick] ?? records[0];
  const href = (r: WallRecord) => `/releases/${r.slug}`;
  const onWall = !!rec && p.current?.albumHref === href(rec);
  const spinning = onWall && p.playing;
  // Whatever FRSH volume is playing (it may have been started elsewhere on the site).
  const playingIdx = records.findIndex((r) => p.current?.albumHref === href(r));

  // When a new record goes up, the music waits until the disc is out of the sleeve (sleeve lands 0.7s, disc
  // slides 0.9s). It is still started inside the tap (iPhone Safari only allows that) and held straight away.
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (hold.current && clearTimeout(hold.current)), []);
  const startAfterDisc = (items: PlayItem[], swapped: boolean) => {
    if (hold.current) clearTimeout(hold.current);
    p.playList(items, 0);
    const still = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = p.audio();
    if (!swapped || still || !el) return;
    el.pause();
    const src = el.src;
    hold.current = setTimeout(() => {
      hold.current = null;
      if (el.src === src && el.paused) el.play().catch(() => {});
    }, 1450);
  };

  const play = (i: number) => {
    const r = records[i];
    if (hold.current) {
      clearTimeout(hold.current);
      hold.current = null;
    }
    if (p.current?.albumHref === href(r)) {
      if (i !== pick) setPick(i);
      return p.toggle();
    }
    const swapped = i !== pick;
    if (swapped) {
      setPick(i);
      setSwap((n) => n + 1);
    }
    const items = lists.current.get(r.slug);
    if (items?.length) startAfterDisc(items, swapped);
    else load(r.slug).then((it) => it.length && startAfterDisc(it, swapped));
  };

  // A series bundle: every volume of it, in order, as one long play.
  const bundles = records.reduce<{ series: string; idx: number[] }[]>((out, r, i) => {
    const last = out[out.length - 1];
    if (last?.series === r.series) last.idx.push(i);
    else out.push({ series: r.series, idx: [i] });
    return out;
  }, []);
  const bundleOn = (b: { idx: number[] }) => b.idx.length > 1 && b.idx.every((i) => p.queue.some((q) => q.albumHref === href(records[i])));
  const playBundle = (b: { series: string; idx: number[] }) => {
    if (bundleOn(b)) return p.toggle();
    const first = b.idx[0];
    const swapped = first !== pick;
    if (swapped) {
      setPick(first);
      setSwap((n) => n + 1);
    }
    const ready = b.idx.map((i) => lists.current.get(records[i].slug));
    if (ready.every((l) => l?.length)) startAfterDisc(ready.flat() as PlayItem[], swapped);
    else Promise.all(b.idx.map((i) => load(records[i].slug))).then((ls) => startAfterDisc(ls.flat(), swapped));
  };
  // The wall follows the bundle as it moves from one volume to the next.
  useEffect(() => {
    const i = records.findIndex((r) => p.current?.albumHref === href(r));
    if (i >= 0 && i !== pick) {
      setPick(i);
      setSwap((n) => n + 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.current?.albumHref]);

  if (!rec) return null;
  const vols = bundles.find((b) => b.series === rec.series)?.idx.length ?? 1;
  const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
  const trackNo = onWall ? p.queue.slice(0, p.index + 1).filter((q) => q.albumHref === href(rec)).length : 0;
  const [head, tail] = [rec.series.replace(/\s+(FRSH|Square)\b.*/, ""), rec.series.match(/\b(FRSH|Square)\b.*/)?.[0] ?? ""];
  return (
    <div className={`fw${spinning ? " is-playing" : ""}`} ref={root}>
      <div className="fw-wall">
        <div className="fw-title" key={`t${swap}`}>
          <span className="mono">
            {rec.vol}
            {vols > 1 && /^Vol\b/.test(rec.vol) ? ` of ${ROMAN[vols] ?? vols}` : ""}
            {rec.vol.toLowerCase().startsWith(rec.line.toLowerCase()) ? "" : ` · ${rec.line}`}
          </span>
          <h3 className="display">{head}</h3>
          <span className="fw-title-sub display">{tail}</span>
        </div>

        <div className="fw-deck" key={`d${swap}`}>
          <span className="fw-lamp" aria-hidden="true" />
          <button className="fw-record" onClick={() => play(pick)} aria-label={`${spinning ? "Pause" : "Play"} ${rec.series} ${rec.vol}`}>
            <span className="fw-vinyl">
              <span className="fw-label" style={{ backgroundImage: `url(${rec.small})` }} />
            </span>
          </button>
          <Link className="fw-sleeve" href={href(rec)} aria-label={`Open ${rec.series} ${rec.vol}`}>
            <img src={rec.cover} alt="" />
          </Link>
          <svg className="fw-arm" viewBox="0 0 120 300" aria-hidden="true">
            <circle cx="60" cy="40" r="30" fill="#d9d6cf" />
            <circle cx="60" cy="40" r="20" fill="#f4f2ec" stroke="#bdb8ad" strokeWidth="2" />
            <circle cx="60" cy="40" r="6" fill="#8d887e" />
            <rect x="55" y="2" width="10" height="22" rx="3" fill="#9a958b" />
            <path d="M60 46 L60 236 L46 262" fill="none" stroke="#cfcac0" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="30" y="252" width="26" height="34" rx="4" transform="rotate(28 43 269)" fill="#2a2a2c" />
            <rect x="38" y="258" width="6" height="8" rx="1" transform="rotate(28 43 269)" fill="var(--gold)" />
          </svg>
        </div>

        <div className="fw-now" role="status">
          <button className="fw-now-btn" onClick={() => play(pick)} aria-label={spinning ? "Pause" : "Play"}>
            {spinning ? (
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
          <span className="fw-now-text">
            <b>{onWall && p.current ? p.current.title : `${rec.series} ${rec.vol}`}</b>
            <span className="mono">{onWall ? `Track ${trackNo} of ${rec.songs}` : `${rec.songs} songs · tap to play`}</span>
          </span>
          <span className="fw-eq" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
        </div>

        {/* A floating oak record cabinet: records filed inside, two sleeves leaning on top (tap to play). */}
        <div className="fw-cabinet">
          <div className="fw-cab-top">
            {[3, 7].map((k, n) => {
              const i = (pick + k) % records.length;
              const r = records[i];
              return (
                <button key={r.slug} className={`fw-lean fw-lean-${n}`} onClick={() => play(i)} aria-label={`Play ${r.series} ${r.vol}`} title={`${r.series} ${r.vol}`}>
                  <img src={r.small} alt="" loading="lazy" />
                </button>
              );
            })}
          </div>
          <div className="fw-cab-box" aria-hidden="true">
            {[0, 1].map((cell) => (
              <div className="fw-cab-cell" key={cell}>
                {Array.from({ length: 22 }, (_, k) => {
                  const r = records[(k * 5 + cell * 7) % records.length];
                  return (
                    <i
                      key={k}
                      style={{ backgroundImage: `url(${r.small})`, "--rh": `${84 + ((k * 13 + cell * 5) % 14)}%`, "--rx": `${(k * 37 + cell * 11) % 100}%`, "--rt": `${((k * 7 + cell) % 5) - 2}deg` } as CSSProperties}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="fw-shelf-wrap">
        <div className="fw-shelf-in">
          <div className="fw-shelf" role="list" aria-label="FRSH volumes">
            {bundles.map((bd) => (
              <div className={`fw-bundle${bundleOn(bd) && p.playing ? " is-live" : ""}`} key={bd.series}>
                <div className="fw-bundle-spines">
                  {bd.idx.map((i) => {
                    const r = records[i];
                    const cls = ["fw-spine", i === pick && "is-out", i === playingIdx && p.playing && "is-live"];
                    return (
                      <button
                        key={r.slug}
                        role="listitem"
                        className={cls.filter(Boolean).join(" ")}
                        style={{ backgroundImage: `url(${r.small})`, "--h": `${88 + ((i * 37) % 13)}%`, "--x": `${(i * 29) % 100}%` } as CSSProperties}
                        onClick={() => play(i)}
                        aria-label={`Play ${r.series} ${r.vol}`}
                        title={`${r.series} ${r.vol}`}>
                        <span className="fw-spine-text">
                          <b>{spineName(r.series)}</b>
                          <span>{r.vol.startsWith(`${spineName(r.series)} `) ? r.vol.slice(spineName(r.series).length + 1) : r.vol}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {bd.idx.length > 1 && (
                  <button className="fw-plate" title={`${bd.series}: ${bd.idx.length} volumes, ${bd.idx.reduce((n, i) => n + records[i].songs, 0)} songs`} onClick={() => playBundle(bd)} aria-label={`Play the ${bd.series} bundle, ${bd.idx.length} volumes`}>
                    <span aria-hidden="true">{bundleOn(bd) && p.playing ? "❚❚" : "▶"}</span>
                    <b>{plateName(records[bd.idx[0]])}</b>
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="fw-plank" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
