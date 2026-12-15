import type { Slide } from "@/components/poster-hero";
import type { Catalog } from "@/lib/catalog";
import { img } from "@/lib/img";
import { toRow } from "@/lib/rows";
import { seededShuffle } from "@/lib/seeded";
import { FEATURED_RELEASES, HERO_ALBUMS, dayKey } from "@/lib/site";

/** The home hero's slides: every artist with a portrait, in a new order each day, each with its lead album. */
export function heroSlides(c: Catalog): Slide[] {
  return seededShuffle(
    c.artists.filter((a) => a.portrait),
    `hero:${dayKey()}`,
  ).flatMap((a) => {
    const albums = a.albumSlugs.map((s) => c.albumBySlug.get(s)!).filter(Boolean);
    const al =
      albums.find((x) => x.title === HERO_ALBUMS[a.slug]) ??
      albums.find((x) => FEATURED_RELEASES.some(([t, s]) => t === x.title && s === a.slug)) ??
      [...albums].sort((x, y) => Number(!!y.cover) - Number(!!x.cover) || y.songIds.length - x.songIds.length)[0];
    if (!al) return [];
    return [
      {
        slug: a.slug,
        name: a.name,
        line: [a.imprintName, a.genre].filter(Boolean).join(" · "),
        portrait: img(a.portrait!, 1080),
        drop: `${al.title} — ${a.name}`,
        items: al.songIds.map((id) => toRow(c.songById.get(id)!, c)),
      },
    ];
  });
}
