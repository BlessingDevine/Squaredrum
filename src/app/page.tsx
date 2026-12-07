import Link from "next/link";
import { PosterHero } from "@/components/poster-hero";
import { heroSlides } from "@/lib/hero-slides";
import { RELEASE_LINES, storyFor, storyOpening } from "@/lib/album-stories";
import { OnAirDeck } from "@/components/on-air";
import { ImprintCarousel } from "@/components/imprint-carousel";
import { ReleaseBook } from "@/components/release-book";
import { SeriesRoom } from "@/components/series-room";
import { RosterArrows, RosterRow } from "@/components/roster-row";
import { Ecosystem, SectionHead, ServiceCards, Stats, Story, rosterCard } from "@/components/sections";
import { type Album, type Imprint, getCatalog, getOnAirSnapshot, sized } from "@/lib/catalog";
import { frshSeries, squareSeries } from "@/lib/frsh";
import { seededShuffle } from "@/lib/seeded";
import { IMPRINTS, dayKey } from "@/lib/site";
import { imprintLogo } from "@/lib/imprint-logos";

// Rebuilt every minute so "on air" is never far behind on first paint;
// the deck then keeps itself current in the browser.
export const revalidate = 60;

export default async function Home() {
  const [c, { at, channels: onAir }] = await Promise.all([getCatalog(), getOnAirSnapshot()]);

  const slides = heroSlides(c);

  // New releases: every album with a cover, newest first, by the day it reached the catalogue (or its set
  // release date). Automatic, so each new release shows up on its own (Robert, Nov 2026: no hand-picked list).
  // On the same day an artist's own album comes before compilation volumes, so a big series drop doesn't
  // push it off the row (Robert, Dec 2026: Six Strings, No Hurry was hidden behind six Jazz Square volumes).
  const releases = c.albums
    .filter((a) => a.cover)
    .sort(
      (x, y) =>
        y.released.localeCompare(x.released) ||
        Number(x.compilation) - Number(y.compilation) ||
        x.title.localeCompare(y.title, undefined, { numeric: true }),
    )
    .slice(0, 10);
  const frsh = frshSeries(c);
  const square = squareSeries(c);
  // Every artist with a photo (not the house collections), in a new order each day.
  const roster = seededShuffle(c.voices.filter((a) => a.portrait), `roster:${dayKey()}`).flatMap((a) => rosterCard(a, c) ?? []);
  const ticker = [
    `Musicsquare Radio · ${c.channels.length} live channels`,
    `${(Math.floor(c.songs.length / 100) * 100).toLocaleString("en-US")}+ songs`,
    `${c.imprints.length} imprints`,
    "GoSquare app · on the App Store and Google Play",
    slides[0] ? `New drop: ${slides[0].drop}` : "New music every week",
    "Music without borders",
  ];

  return (
    <main>
      <PosterHero slides={slides} />

      <div className="ticker mono" aria-hidden="true">
        <div className="ticker-track">
          {[...ticker, ...ticker].map((t, i) => (
            <span key={i}>{t}</span>
          ))}
        </div>
      </div>

      <section className="sec wrap home-releases" id="releases">
        <SectionHead eyebrow="Discography" title="New releases.">
          <Link className="btn btn-ink" href="/releases">
            All releases →
          </Link>
        </SectionHead>
        <ReleaseBook
          releases={releases.map((al) => {
            const imp = al.imprintSlug ? c.imprintBySlug.get(al.imprintSlug) : undefined;
            return {
              slug: al.slug,
              title: al.title,
              artist: al.artist,
              imprint: imp?.name ?? null,
              songs: al.songIds.length,
              cover: sized(al.cover, 600),
              about: releaseBlurb(al, imp),
            };
          })}
        />
      </section>

      <section className="sec wrap" id="onair">
        <SectionHead eyebrow="On air now" title="Press play.">
          <p>What&apos;s playing on every Musicsquare Radio channel at this very moment. Pick a channel and join everyone listening.</p>
        </SectionHead>
        <OnAirDeck initial={onAir} at={at} imprintNames={Object.fromEntries(IMPRINTS.map((i) => [i.slug, i.name]))} />
      </section>

      <section className="sec dark roster-head" id="roster">
        <div className="wrap">
          <SectionHead
            eyebrow="The roster"
            title={
              <>
                Voices of
                <br />
                the house.
              </>
            }
          >
            <div className="roster-actions">
              <Link className="btn btn-ghost-light" href="/artists">
                All {c.voices.length} artists →
              </Link>
              <RosterArrows />
            </div>
          </SectionHead>
        </div>
        <RosterRow artists={roster} />
      </section>

      {frsh.length > 0 && (
        <section className="fw-room" id="frsh">
          <SeriesRoom
            tabs={[
              {
                key: "frsh",
                label: "FRSH Series",
                eyebrow: "New series",
                title: (
                  <>
                    The FRSH
                    <br />
                    Series.
                  </>
                ),
                blurb: `Fresh voices, one genre at a time — ${frsh.reduce((n, s) => n + s.albums.length, 0)} volumes and ${frsh.reduce((n, s) => n + s.songs, 0).toLocaleString("en-US")} songs so far. Pull a record off the shelf to play it, or tap a brass plate to play a whole series.`,
                records: frsh.flatMap((s) =>
                  s.albums.map((al, i) => ({
                    slug: al.slug,
                    series: s.name,
                    vol: al.title.slice(s.name.length).trim() || "Vol I",
                    line: s.line,
                    songs: al.songs,
                    cover: s.images[i],
                    small: al.cover,
                  })),
                ),
              },
              ...(square.length
                ? [
                    {
                      key: "square",
                      label: "Square Series",
                      eyebrow: "The house compilations",
                      title: (
                        <>
                          The Square
                          <br />
                          Series.
                        </>
                      ),
                      blurb: `${square.length} collections, ${square.reduce((n, s) => n + s.albums.length, 0)} albums and ${square.reduce((n, s) => n + s.songs, 0).toLocaleString("en-US")} songs, from Lounge to Kingston. Pull a record off the shelf to play it, or tap a brass plate to play a whole collection.`,
                      records: square.flatMap((s) =>
                        s.albums.map((al, i) => ({
                          slug: al.slug,
                          series: s.name,
                          vol: s.vols[i],
                          line: s.line,
                          songs: al.songs,
                          cover: s.images[i],
                          small: al.cover,
                        })),
                      ),
                    },
                  ]
                : []),
            ]}
          />
        </section>
      )}

      <section className="sec wrap imprints" id="imprints">
        <SectionHead
          eyebrow="The family"
          title={
            <>
              {c.imprints.length} imprints.
              <br />
              One house.
            </>
          }
        >
          <p>Every sound has a home. Each imprint is its own label — its own artists, its own identity, its own live channel on Musicsquare Radio.</p>
        </SectionHead>
        <ImprintCarousel
          imprints={c.imprints.map((i) => ({
            slug: i.slug,
            name: i.name,
            genre: i.genre,
            cover: sized(i.cover, 600),
            logo: imprintLogo(i.slug),
            artists: i.artistSlugs.length,
            songs: i.songCount,
          }))}
        />
      </section>

      <Ecosystem channelNames={c.channels.map((ch) => ch.name)} />

      <Story />

      <section className="sec wrap dark" id="work">
        <Stats c={c} />
        <SectionHead
          eyebrow="Work with us"
          title={
            <>
              Let&apos;s make
              <br />
              noise together.
            </>
          }
        >
          <p>Our artists promote, hype, educate and entertain — openly AI personas with real audiences, ready to work with your brand.</p>
        </SectionHead>
        <ServiceCards />
      </section>
    </main>
  );
}

/**
 * The few lines on a release's page in the home release book: its written line (RELEASE_LINES), else the opening of
 * the album's approved story, else (a compilation not yet written up) a plain line from its imprint and genre.
 */
function releaseBlurb(al: Album, imp: Imprint | undefined): string {
  if (RELEASE_LINES[al.slug]) return RELEASE_LINES[al.slug];
  const story = storyFor(al.artistSlug, al.title);
  if (story) return storyOpening(story);
  const n = al.songIds.length;
  const genre = imp?.genre ?? "new";
  const from = imp ? ` from ${imp.name}` : "";
  return /\bFRSH\b/.test(al.title)
    ? `Fresh ${genre} voices, one volume at a time: ${n} songs${from}, made to play start to finish.`
    : `A house collection of ${n} ${genre} songs${from}, gathered to play start to finish.`;
}
