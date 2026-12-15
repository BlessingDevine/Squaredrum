import type { Metadata } from "next";
import { ArtistTools } from "@/components/artist-tools";
import { CollectionGrid, RosterRow } from "@/components/roster-row";
import { SectionHead, rosterCard } from "@/components/sections";
import { ArtistStage, type StageArtist } from "@/components/artist-stage";
import { HERO_PHOTOS } from "@/lib/hero-photos";
import { getCatalog, sized } from "@/lib/catalog";
import { img } from "@/lib/img";
import { MOODS } from "@/lib/moods";
import { rosterExtras } from "@/lib/roster-extras";
import { cardPortrait } from "@/lib/site";

export const revalidate = 300;
export const metadata: Metadata = { title: "Artists", description: "The voices of the house — every Squaredrum artist across eighteen imprints." };

export default async function Artists() {
  const c = await getCatalog();
  // Real artists first; the house collections (Country Square, Lofi Square…) get their own section.
  const extras = new Map(c.voices.map((a) => [a.slug, rosterExtras(a, c)]));
  // A collection with several albums stacks its other covers behind the lead one.
  const collections = c.collections.flatMap((a) => {
    const card = rosterCard(a, c);
    if (!card) return [];
    const albums = a.albumSlugs.flatMap((s) => {
      const al = c.albumBySlug.get(s);
      return al?.cover ? [al] : [];
    });
    // Lead cover first (Lounge West for Lounge Square), then newest first: the order the picker lists them.
    // The browser then shuffles the collections and puts a different album in front each visit (CollectionGrid).
    albums.sort((x, y) => Number(sized(y.cover, 600) === card.image) - Number(sized(x.cover, 600) === card.image) || y.released.localeCompare(x.released));
    return [
      {
        name: card.name,
        artistSlug: card.slug,
        line: card.line,
        images: albums.length ? albums.map((al) => sized(al.cover, 600)!) : [card.image],
        portrait: card.isPortrait ? card.image : undefined,
        albums: albums.map((al) => ({ slug: al.slug, title: al.title, cover: sized(al.cover, 300)!, songs: al.songIds.length })),
      },
    ];
  });
  // The wall's front card grows large, so its photos are the sharper 1080 size.
  const wall = c.voices.flatMap((a) => {
    const card = rosterCard(a, c);
    const x = extras.get(a.slug)!;
    return card && a.portrait ? [{ ...card, image: img(cardPortrait(a.slug, a.portrait), 1080), words: x.words, moods: x.moods }] : [];
  });
  const surprise = c.voices.flatMap((a) => {
    const start = extras.get(a.slug)!.start;
    return start ? [{ slug: a.slug, start }] : [];
  });
  // The hero's photo strips: real artists with a large hero photo, through Next's resizer.
  const heroUrl = (slug: string, w: number) => `/_next/image?url=${encodeURIComponent(`/roster/hero/${slug}.jpg`)}&w=${w}&q=85`;
  const stage: StageArtist[] = c.voices
    .filter((a) => HERO_PHOTOS.has(a.slug))
    .map((a) => ({
      slug: a.slug,
      name: a.name,
      genre: a.genre ?? (a.imprintSlug ? (c.imprintBySlug.get(a.imprintSlug)?.genre ?? "") : ""),
      photo: heroUrl(a.slug, 1200),
      srcSet: [640, 828, 1200].map((w) => `${heroUrl(a.slug, w)} ${w}w`).join(", "),
    }));
  return (
    <main>
      <ArtistStage artists={stage} />
      {/* The roster as a curved wall: one artist at a time comes forward to the front with a line in their own
          words, then the next (Robert, Dec 2026). Every name sits under it; the search and moods narrow both. */}
      <section className="artists-wall" id="all-artists" aria-label="All artists">
        <div className="wrap">
          <ArtistTools hasCollections={collections.length > 0} moods={MOODS} surprise={surprise} />
        </div>
        <RosterRow artists={wall} auto />
        <p className="artist-none mono wrap" hidden>
          No artists match that search.
        </p>
      </section>
      {collections.length > 0 && (
        <section className="sec wrap light-artists artist-results" id="collections">
          <SectionHead eyebrow="House collections" title="The collections.">
            <p>Themed series from our labels — Country Square, Lofi Square, Easy Sunday and more.</p>
          </SectionHead>
          <CollectionGrid series={collections} />
        </section>
      )}
    </main>
  );
}
