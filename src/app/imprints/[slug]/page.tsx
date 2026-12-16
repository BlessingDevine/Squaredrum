import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PlayButton, TrackList } from "@/components/play";
import { ArtistCard } from "@/components/roster-row";
import { ImprintHero } from "@/components/imprint-stage";
import { ReleaseCard, rosterCard } from "@/components/sections";
import { getCatalog, sized } from "@/lib/catalog";
import { RADIO_URL } from "@/lib/config";
import { toRow } from "@/lib/rows";
import { IMPRINTS } from "@/lib/site";

export const revalidate = 300;

export function generateStaticParams() {
  return IMPRINTS.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: PageProps<"/imprints/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const imp = (await getCatalog()).imprintBySlug.get(slug);
  if (!imp) return {};
  return { title: imp.name, description: `${imp.name} — ${imp.genre}. ${imp.blurb}`, openGraph: { images: imp.cover ? [sized(imp.cover, 600)!] : [] } };
}

export default async function ImprintPage({ params }: PageProps<"/imprints/[slug]">) {
  const { slug } = await params;
  const c = await getCatalog();
  const imp = c.imprintBySlug.get(slug);
  if (!imp) notFound();

  // Artists first, then the label's collections (Lofi Square…) in their own row of square covers.
  const cardsFor = (collection: boolean) =>
    imp.artistSlugs.flatMap((s) => {
      const a = c.artistBySlug.get(s);
      return a && !!a.collection === collection ? (rosterCard(a, c) ?? []) : [];
    });
  const artists = cardsFor(false);
  const collections = cardsFor(true);
  const albums = imp.albumSlugs.map((s) => c.albumBySlug.get(s)!).filter(Boolean);
  const songs = c.songs.filter((s) => s.imprintSlug === imp.slug);
  const rows = songs.slice(0, 12).map((s) => toRow(s, c));
  const all = songs.map((s) => toRow(s, c));
  const at = c.imprints.findIndex((m) => m.slug === imp.slug);
  const prev = c.imprints[(at - 1 + c.imprints.length) % c.imprints.length];
  const next = c.imprints[(at + 1) % c.imprints.length];

  return (
    <main>
      <ImprintHero name={imp.name} genre={imp.genre} blurb={imp.blurb} big={sized(imp.cover, "full")} prev={prev} next={next}>
        {songs.length > 0 ? (
          <>
            <PlayButton items={all} label="Play imprint" className="is-btn" />
            {imp.channelSlug && (
              <a className="is-pill" href={`${RADIO_URL}/channels`} target="_blank" rel="noopener">
                <span className="live-dot" />
                Live channel ↗
              </a>
            )}
            <span className="is-count">{songs.length} songs</span>
          </>
        ) : (
          <span className="is-count">Music coming soon</span>
        )}
      </ImprintHero>

      {artists.length > 0 && (
        <section className="sec wrap light-artists">
          <div className="group-title" style={{ marginTop: 0 }}>
            <h2 className="display">Artists</h2>
            <span className="mono">{artists.length}</span>
          </div>
          <div className="grid-artists">
            {artists.map((a) => (
              <ArtistCard key={a.slug} a={a} />
            ))}
          </div>
        </section>
      )}

      {collections.length > 0 && (
        <section className="sec wrap light-artists">
          <div className="group-title" style={{ marginTop: 0 }}>
            <h2 className="display">Collections</h2>
            <span className="mono">{collections.length}</span>
          </div>
          <div className="grid-artists grid-collections">
            {collections.map((a) => (
              <ArtistCard key={a.slug} a={a} />
            ))}
          </div>
        </section>
      )}

      {albums.length > 0 && (
        <section className="sec wrap dark">
          <div className="group-title" style={{ marginTop: 0 }}>
            <h2 className="display">Releases</h2>
            <Link className="mono" href={`/releases?imprint=${imp.slug}`}>
              All {imp.name} releases →
            </Link>
          </div>
          <div className="grid-albums">
            {albums.map((al) => (
              <ReleaseCard key={al.slug} album={al} c={c} />
            ))}
          </div>
        </section>
      )}

      {rows.length > 0 && (
        <section className="sec wrap">
          <div className="group-title" style={{ marginTop: 0 }}>
            <h2 className="display">Listen</h2>
            <span className="mono">A selection from the catalogue</span>
          </div>
          <TrackList rows={rows} />
        </section>
      )}

      {songs.length === 0 && (
        <section className="sec wrap">
          <p className="empty">
            {imp.name} is warming up. Its first releases are on the way — <Link href="/contact">get in touch</Link> or join the newsletter below to hear first.
          </p>
        </section>
      )}
    </main>
  );
}
