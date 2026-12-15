import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ReleaseStore, type StoreEntry } from "@/components/release-store";
import { ArtistStackCard, ReleaseCard } from "@/components/sections";
import { ReleaseStage, type StageRelease } from "@/components/release-stage";
import { type Album, getCatalog, sized } from "@/lib/catalog";
import { DrumrollForm } from "@/components/forms";

export const metadata: Metadata = { title: "Releases", description: "Every Squaredrum album and collection, across eighteen imprints." };

const newestFirst = (a: Album, b: Album) => b.released.localeCompare(a.released) || b.arrived.localeCompare(a.arrived) || a.title.localeCompare(b.title, undefined, { numeric: true });

/** A compilation's series name: "Dance Square Vol 2" → "Dance Square", "Easy Sunday II" → "Easy Sunday". */
function seriesName(title: string) {
  return title.replace(/\s+(vol\.?\s*)?([ivx]+|\d+)$/i, "").trim();
}
/** A volume's number from its title: "UK FRSH Vol IV" → 4, "Dance Square Vol 2" → 2, no number → 0. */
function volNum(title: string) {
  const m = title.match(/\s(?:vol\.?\s*)?([ivx]+|\d+)$/i);
  if (!m) return 0;
  if (/^\d+$/.test(m[1])) return Number(m[1]);
  const v: Record<string, number> = { i: 1, v: 5, x: 10 };
  const d = m[1].toLowerCase().split("").map((ch) => v[ch]);
  return d.reduce((n, x, i) => n + (x < (d[i + 1] ?? 0) ? -x : x), 0);
}
const seriesSlug = (al: Album) => `${al.imprintSlug}-${seriesName(al.title)}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** Collections that hold several series, each shown as its own stack: World FRSH = one stack per country (Robert, Dec 2026). */
const SPLIT_BY_SERIES = new Set(["world-frsh"]);

/**
 * Fold the compilations by series. A collection with several albums under one
 * artist (R&B Square, which includes Love in Paris) folds by that artist; the
 * rest fold by title (Dance Square Vol 1 & 2, Easy Sunday I & II).
 */
function bySeries(albums: Album[]): { albums: Album[]; name?: string }[] {
  const perArtist = new Map<string, number>();
  for (const al of albums) if (al.artistSlug) perArtist.set(al.artistSlug, (perArtist.get(al.artistSlug) ?? 0) + 1);
  const groups = new Map<string, Album[]>();
  for (const al of albums) {
    const byArtist = al.artistSlug && perArtist.get(al.artistSlug)! > 1 && !SPLIT_BY_SERIES.has(al.artistSlug);
    const key = byArtist ? `artist:${al.artistSlug}` : `series:${seriesSlug(al)}`;
    groups.set(key, [...(groups.get(key) ?? []), al]);
  }
  return [...groups.entries()].map(([key, g]) => {
    const oneArtist =
      key.startsWith("artist:") || (g[0].artistSlug && !SPLIT_BY_SERIES.has(g[0].artistSlug) && g.every((al) => al.artistSlug === g[0].artistSlug));
    return oneArtist ? { albums: g } : { albums: g, name: seriesName(g[0].title) };
  });
}


export default async function Releases({ searchParams }: PageProps<"/releases">) {
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const c = await getCatalog();
  const all = c.albums.filter((a) => a.cover).sort(newestFirst);
  const imprints = c.imprints.filter((i) => all.some((a) => a.imprintSlug === i.slug));

  // One entry per artist album, and one per compilation series (its volumes in a menu), newest first.
  const groups = [...all.filter((a) => !a.compilation).map((al) => ({ albums: [al], name: undefined as string | undefined })), ...bySeries(all.filter((a) => a.compilation))].sort((x, y) =>
    newestFirst(x.albums[0], y.albums[0]),
  );
  const entries: StoreEntry[] = [];
  const featured: StageRelease[] = [];
  const grid: Record<string, ReactNode> = {};
  groups.forEach((g, rank) => {
    const vols = g.albums.length > 1 ? [...g.albums].sort((a, b) => volNum(a.title) - volNum(b.title) || a.title.localeCompare(b.title, undefined, { numeric: true })) : g.albums;
    const first = vols[0];
    const imp = first.imprintSlug ? c.imprintBySlug.get(first.imprintSlug) : undefined;
    const key = first.slug;
    entries.push({
      key,
      title: g.albums.length > 1 ? (g.name ?? first.artist) : first.title,
      artist: first.artist,
      // Only real artists link; collections and series (World FRSH, Lounge Square…) are plain text (Robert, Dec 2026).
      artistHref: first.artistSlug && c.artistBySlug.get(first.artistSlug)?.collection === false ? `/artists/${first.artistSlug}` : null,
      slug: first.slug,
      cover: sized(first.cover, 300),
      genre: imp?.genre ?? "",
      imprintSlug: first.imprintSlug,
      imprintName: imp?.name ?? null,
      compilation: first.compilation,
      year: g.albums.map((a) => a.released.slice(0, 4)).sort().at(-1)!,
      songs: g.albums.reduce((n, a) => n + a.songIds.length, 0),
      rank,
      added: g.albums.map((a) => a.added).sort().at(-1)!,
      volumes: g.albums.length > 1 ? vols.map((a) => ({ slug: a.slug, title: a.title, songs: a.songIds.length, cover: sized(a.cover, 300) })) : [],
    });
    // The stage at the top: the five newest releases, full-size covers.
    if (rank < 5) {
      const songs = g.albums.reduce((n, a) => n + a.songIds.length, 0);
      featured.push({
        slug: first.slug,
        title: g.albums.length > 1 ? (g.name ?? first.artist) : first.title,
        artist: g.albums.length > 1 && g.name ? (imp?.name ?? first.artist) : first.artist,
        artistHref: first.artistSlug && c.artistBySlug.get(first.artistSlug)?.collection === false ? `/artists/${first.artistSlug}` : null,
        facts: [imp?.genre, g.albums.map((a) => a.released.slice(0, 4)).sort().at(-1), `${songs} songs`, g.albums.length > 1 ? `${g.albums.length} volumes` : ""].filter(Boolean).join(" · "),
        cover: sized(first.cover, "full"),
      });
    }
    grid[key] = g.albums.length > 1 ? <ArtistStackCard albums={g.albums} c={c} name={g.name} /> : <ReleaseCard album={first} c={c} />;
  });

  const genres = imprints.map((i) => ({ value: i.slug, genre: i.genre, label: i.name })).sort((a, b) => a.genre.localeCompare(b.genre));
  const genreOf = (v: string) => (imprints.some((i) => i.slug === v) ? v : "");
  const initial = {
    genre: genreOf(one("imprint")) || genreOf(one("genre")),
    format: one("kind") === "compilations" ? "compilations" : ["albums", "compilations"].includes(one("format")) ? one("format") : "all",
    sort: ["az", "artist"].includes(one("sort")) ? one("sort") : "newest",
    view: one("view") === "grid" ? "grid" : "list",
    fresh: one("new") === "1",
    q: one("q").slice(0, 100),
  };

  return (
    <main className="rx-page">
      <ReleaseStage releases={featured} />
      <section className="sec wrap rel-top">
        {/* eslint-disable-next-line react-hooks/purity -- server render: "new this month" is measured from request time */}
        <ReleaseStore entries={entries} grid={grid} genres={genres} initial={initial} now={Date.now()} />
      </section>

      <section className="sec wrap" style={{ paddingTop: 0 }}>
        <div className="drumroll-band">
          <div>
            <div className="eyebrow mono">Drumroll</div>
            <h2 className="display">New Music Friday, in your inbox.</h2>
            <p className="lede">New albums go live every Friday at 9 AM Pacific. Drumroll lands at the same moment, with what&rsquo;s out today and what&rsquo;s happening across Squaredrum.</p>
          </div>
          <div>
            <DrumrollForm source="releases" tone="light" />
          </div>
        </div>
      </section>
    </main>
  );
}
