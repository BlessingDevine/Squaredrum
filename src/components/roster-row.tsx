"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { type StackAlbum, StackPicker } from "./stack-picker";

export type RosterCard = { slug: string; name: string; line: string; image: string; isPortrait: boolean };

/** The home page's roster row. The page is cached, so the server's order is the same for everyone; once in
 *  the browser the cards are shuffled again, so the order changes every time the site opens (Robert, Dec 2026). */
export function RosterRow({ artists }: { artists: RosterCard[] }) {
  const [order, setOrder] = useState(artists);
  useEffect(() => {
    const a = [...artists];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    setOrder(a);
  }, [artists]);
  return (
    <div className="roster-row" id="roster-row">
      {order.map((a) => (
        <ArtistCard key={a.slug} a={a} />
      ))}
    </div>
  );
}

/** The roster's ← → buttons; they sit in the section header beside "All artists" (desktop only). */
export function RosterArrows() {
  const by = (px: number) => document.getElementById("roster-row")?.scrollBy({ left: px, behavior: "smooth" });
  return (
    <div className="roster-ctrl roster-ctrl-head">
      <button onClick={() => by(-600)} aria-label="Scroll left">
        ←
      </button>
      <button onClick={() => by(600)} aria-label="Scroll right">
        →
      </button>
    </div>
  );
}

export function ArtistCard({ a }: { a: RosterCard }) {
  return (
    <Link className="artist" href={`/artists/${a.slug}`}>
      <div className={`ph${a.isPortrait ? "" : " cover"}`}>
        <img src={a.image} alt={a.name} loading="lazy" />
      </div>
      <b>{a.name}</b>
      <span className="mono">{a.line}</span>
    </Link>
  );
}

/**
 * A house collection on /artists. One with several albums shows its other covers stacked behind
 * the first (up to two), like the series stacks on /releases.
 */
export function CollectionCard({ a, behind, albums }: { a: RosterCard; behind: string[]; albums: StackAlbum[] }) {
  const count = albums.length;
  const inner = (
    <>
      <div className="stack-wrap">
        {[...behind].reverse().map((src) => (
          <img key={src} className="behind" src={src} alt="" loading="lazy" />
        ))}
        <div className={`ph${a.isPortrait ? "" : " cover"}`}>
          <img src={a.image} alt={a.name} loading="lazy" />
        </div>
      </div>
      <b>{a.name}</b>
      <span className="mono">{count > 1 ? `${count} albums · ${a.line}` : a.line}</span>
    </>
  );
  // A stack opens a picker of its albums; a single album goes to the collection's page.
  return count > 1 ? (
    <StackPicker className="artist stacked" href={`/artists/${a.slug}`} title={a.name} albums={albums} more={{ href: `/artists/${a.slug}`, label: "Collection page" }}>
      {inner}
    </StackPicker>
  ) : (
    <Link className="artist" href={`/artists/${a.slug}`}>
      {inner}
    </Link>
  );
}

export type FrshStack = { name: string; artistSlug: string; line: string; images: string[]; albums: StackAlbum[]; portrait?: string };

/** Home "The FRSH Series". The page is cached, so once in the browser the series are shuffled and each stack
 *  shows a different volume in front: it changes every time the site opens (Robert, Dec 2026, as in GoSquare).
 *  The picker still lists the volumes in order. */
export function FrshGrid({ series }: { series: FrshStack[] }) {
  return <StackGrid series={series} className="grid-artists grid-collections grid-frsh" />;
}

/** /artists "The collections": the same — a new order and a different album in front every visit. A collection
 *  with a portrait keeps it in front; only the covers behind it rotate. */
export function CollectionGrid({ series }: { series: FrshStack[] }) {
  return <StackGrid series={series} className="grid-artists grid-collections" />;
}

function StackGrid({ series, className }: { series: FrshStack[]; className: string }) {
  const [order, setOrder] = useState(() => series.map((s) => ({ s, front: 0 })));
  useEffect(() => {
    const a = series.map((s) => ({ s, front: Math.floor(Math.random() * s.images.length) }));
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    setOrder(a);
  }, [series]);
  return (
    <div className={className}>
      {order.map(({ s, front }) => {
        const n = s.images.length;
        const at = (k: number) => (front + k) % n;
        // With a portrait in front, the covers behind start at the rotated album; otherwise after it.
        const skip = s.portrait ? 0 : 1;
        return (
          <CollectionCard
            key={s.name}
            a={{ slug: s.artistSlug, name: s.name, line: s.line, image: s.portrait ?? s.images[at(0)], isPortrait: !!s.portrait }}
            behind={[0, 1].map((k) => k + skip).filter((k) => k < s.albums.length).map((k) => s.albums[at(k)].cover)}
            albums={s.albums}
          />
        );
      })}
    </div>
  );
}
