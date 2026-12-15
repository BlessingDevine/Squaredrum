import type { Slide } from "@/components/poster-hero";
import type { Catalog } from "@/lib/catalog";
import { HERO_PHOTOS } from "@/lib/hero-photos";
import { img } from "@/lib/img";
import { toRow } from "@/lib/rows";
import { seededShuffle } from "@/lib/seeded";
import { FEATURED_RELEASES, HERO_ALBUMS, dayKey } from "@/lib/site";

/** The home hero's slides: every artist with a portrait, in a new order each day, each with its lead album. */
const HERO_SKIP = new Set(["world-frsh", "easy-sunday-i", "easy-sunday-ii"]);
/** "Vol I", "Vol. I", "Volume I" or a bare trailing " I" — volume one of a collection. */
const VOL_ONE = /(\bVol(\.|ume)?\s+I|\s+I)$/i;
const LATER_VOL = /\s(II|III|IV|V)$/;

export function heroSlides(c: Catalog, opts: { all?: boolean } = {}): Slide[] {
  // all: every artist and collection on the roster (the stage hero sample) — collections show their large
  // collection picture from public/roster/hero; anyone with no picture at all is left out.
  // World FRSH, the Easy Sundays and the Square series (every "… Square" collection, as on the Square Series shelf) stay out, and a
  // collection that runs to several volumes shows Vol I only (Robert 2026-12-15): it plays Vol I, and a collection
  // that is itself a later volume (Easy Sunday II) is left out.
  const pic = (a: Catalog["artists"][number]) => a.portrait ?? (opts.all && HERO_PHOTOS.has(a.slug) ? `/roster/hero/${a.slug}.jpg` : null);
  return seededShuffle(
    c.artists.filter((a) => pic(a) && !(opts.all && (HERO_SKIP.has(a.slug) || /\bSquare$/.test(a.name) || (!a.portrait && LATER_VOL.test(a.name))))),
    `hero:${dayKey()}`,
  ).flatMap((a) => {
    const albums = a.albumSlugs.map((s) => c.albumBySlug.get(s)!).filter(Boolean);
    const al =
      albums.find((x) => x.title === HERO_ALBUMS[a.slug]) ??
      (opts.all && !a.portrait ? albums.find((x) => VOL_ONE.test(x.title)) : undefined) ??
      albums.find((x) => FEATURED_RELEASES.some(([t, s]) => t === x.title && s === a.slug)) ??
      [...albums].sort((x, y) => Number(!!y.cover) - Number(!!x.cover) || y.songIds.length - x.songIds.length)[0];
    if (!al) return [];
    return [
      {
        slug: a.slug,
        name: a.name,
        line: [a.imprintName, a.genre].filter(Boolean).join(" · "),
        portrait: img(pic(a)!, 1080),
        drop: `${al.title} — ${a.name}`,
        items: al.songIds.map((id) => toRow(c.songById.get(id)!, c)),
      },
    ];
  });
}
