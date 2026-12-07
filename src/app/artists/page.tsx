import type { Metadata } from "next";
import { ArtistTools } from "@/components/artist-tools";
import { RosterCard } from "@/components/roster-card";
import { RosterOnAir } from "@/components/roster-on-air";
import { CollectionGrid, RosterRow } from "@/components/roster-row";
import { PageHead, SectionHead, rosterCard } from "@/components/sections";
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
  const cards = c.voices.flatMap((a) => rosterCard(a, c) ?? []);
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
    return card && a.portrait ? [{ ...card, image: img(cardPortrait(a.slug, a.portrait), 1080) }] : [];
  });
  const surprise = c.voices.flatMap((a) => {
    const start = extras.get(a.slug)!.start;
    return start ? [{ slug: a.slug, start }] : [];
  });
  return (
    <main>
      <PageHead
        eyebrow="The roster"
        title={
          <>
            Voices of
            <br />
            the house.
          </>
        }
        collage={cards.filter((a) => a.isPortrait).slice(0, 3).map((a) => a.image)}
        lede={`${c.voices.length} artists across ${c.imprints.length} imprints — from R&B and Afrobeats to rock, country and healing music.`}
      />
      {/* The roster as a curved wall: one artist at a time comes forward to the front, then the next (Robert,
          Dec 2026). It replaces the spotlight square; the grid below keeps search, moods and the badges. */}
      <section className="artists-wall" aria-label="Featured artists">
        <RosterRow artists={wall} auto />
      </section>
      <section className="sec wrap light-artists artist-results cards-overlay">
        <ArtistTools hasCollections={collections.length > 0} moods={MOODS} surprise={surprise} />
        <RosterOnAir />
        <div className="grid-artists">
          {cards.map((a) => {
            const x = extras.get(a.slug)!;
            return <RosterCard key={a.slug} a={a} x={{ canvas: x.canvas, words: x.words, isNew: x.isNew, moods: x.moods }} />;
          })}
        </div>
        <p className="artist-none mono" hidden>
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
