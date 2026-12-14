import { rosterCard } from "@/components/sections";
import type { Album, Artist, Catalog, Song } from "./catalog";
import { sized } from "./catalog";
import { toRow } from "./rows";
import { type GenreHit, type SearchIndex, SEARCH_LIMITS, buildIndex, collectGenres, searchIndex } from "./search";

/**
 * The site's side of the universal search (lib/search.ts holds the matching, shared with the app):
 * the catalogue mapped into search items once per catalogue load, and a query turned into
 * grouped results the /search page can draw.
 */

type Indexes = { artists: SearchIndex<Artist>; albums: SearchIndex<Album>; songs: SearchIndex<Song>; genres: SearchIndex<GenreHit> };

const built = new WeakMap<Catalog, Indexes>();

function indexes(c: Catalog): Indexes {
  let ix = built.get(c);
  if (!ix) {
    ix = {
      artists: buildIndex(c.artists.map((a) => ({ name: a.name, extra: [a.genre, a.imprintName].filter(Boolean).join(" "), weight: a.songCount, value: a }))),
      albums: buildIndex(c.albums.map((a) => ({ name: a.title, extra: a.artist, weight: a.songIds.length, value: a }))),
      songs: buildIndex(c.songs.map((s) => ({ name: s.title, extra: `${s.artist} ${s.album}`, value: s }))),
      genres: buildIndex(collectGenres(c.imprints, c.artists)),
    };
    built.set(c, ix);
  }
  return ix;
}

export type SearchResults = {
  artists: { slug: string; name: string; line: string; image: string | null }[];
  albums: { slug: string; title: string; artist: string; cover: string | null }[];
  songs: ReturnType<typeof toRow>[];
  genres: GenreHit[];
};

export function searchCatalog(c: Catalog, q: string): SearchResults {
  const ix = indexes(c);
  return {
    artists: searchIndex(ix.artists, q, SEARCH_LIMITS.artists).map((a) => ({
      slug: a.slug,
      name: a.name,
      line: a.genre ?? a.imprintName ?? "",
      image: rosterCard(a, c)?.image ?? null,
    })),
    albums: searchIndex(ix.albums, q, SEARCH_LIMITS.albums).map((a) => ({ slug: a.slug, title: a.title, artist: a.artist, cover: sized(a.cover, 300) })),
    songs: searchIndex(ix.songs, q, SEARCH_LIMITS.songs).map((s) => toRow(s, c)),
    genres: searchIndex(ix.genres, q, SEARCH_LIMITS.genres),
  };
}
