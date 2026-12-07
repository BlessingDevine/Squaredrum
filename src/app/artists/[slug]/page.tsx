import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Gallery } from "@/components/gallery";
import { DownloadsChip, FollowButton } from "@/components/account";
import { ArtistCanvas } from "@/components/artist-canvas";
import { ArtistOnAir } from "@/components/artist-on-air";
import { InstagramChip, instagramUrl } from "@/components/instagram";
import { PlayButton, TrackList } from "@/components/play";
import { ArtistCard } from "@/components/roster-row";
import { ReleaseCard, leadCover, rosterCard } from "@/components/sections";
import { LyricLine } from "@/components/lyric-line";
import { StartHere } from "@/components/start-here";
import { type ArtistMedia, getArtistMedia } from "@/lib/artist-media";
import { type Album, type Artist, type Catalog, getCatalog, sized } from "@/lib/catalog";
import { SITE_URL } from "@/lib/config";
import { img } from "@/lib/img";
import { toRow } from "@/lib/rows";
import { seededShuffle } from "@/lib/seeded";
import { LYRIC_LINES, type LyricLine as Line } from "@/lib/lyric-lines";
import { OWN_WORDS } from "@/lib/own-words";
import { ownWordsPronoun } from "@/lib/own-words-heading";
import { START_HERE } from "@/lib/start-here";

type Rows = ReturnType<typeof toRow>[];
const fold = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** The artist's "Start here" picks (src/lib/start-here.ts) found among their songs. */
function startHere(slug: string, all: Rows) {
  return (START_HERE[slug] ?? []).flatMap(({ title, why, album, show }) => {
    const row = all.find((r) => fold(r.title) === fold(title) && (!album || r.album === album));
    return row ? [{ ...row, title: show ?? row.title, why }] : [];
  });
}

/**
 * "If you like X": three other artists, from the same label first, then any
 * sharing a word of the genre (R&B, Pop…), then anyone. A different three each
 * day (the page is rebuilt every few minutes), so the same names don't always show.
 */
function YouMightLike({ a, c }: { a: Artist; c: Catalog }) {
  const day = new Date().toISOString().slice(0, 10);
  const words = new Set((a.genre ?? "").toLowerCase().split(/[^a-z&]+/).filter((w) => w.length > 2));
  const others = c.voices.filter((x) => x.slug !== a.slug && x.portrait);
  const label = others.filter((x) => x.imprintSlug && x.imprintSlug === a.imprintSlug);
  const genre = others.filter((x) => !label.includes(x) && (x.genre ?? "").toLowerCase().split(/[^a-z&]+/).some((w) => words.has(w)));
  const rest = others.filter((x) => !label.includes(x) && !genre.includes(x));
  const picks = [label, genre, rest].flatMap((g) => seededShuffle(g, `like:${a.slug}:${day}`)).slice(0, 3);
  const cards = picks.flatMap((x) => rosterCard(x, c) ?? []);
  if (!cards.length) return null;
  return (
    <section className="sec wrap light-artists cards-overlay you-might-like">
      <div className="group-title" style={{ marginTop: 0 }}>
        <h2 className="display">If you like {a.name}</h2>
        <Link className="mono" href="/artists">
          All artists →
        </Link>
      </div>
      <div className="grid-artists grid-like">
        {cards.map((x) => (
          <ArtistCard key={x.slug} a={x} />
        ))}
      </div>
    </section>
  );
}

function StartHereSection({ slug, all }: { slug: string; all: Rows }) {
  const picks = startHere(slug, all);
  if (!picks.length) return null;
  return (
    <div className="start-here-wrap">
      <div className="group-title" style={{ marginTop: 0 }}>
        <h2 className="display">Start here</h2>
        <span className="mono">Three to begin with</span>
      </div>
      <StartHere picks={picks} />
    </div>
  );
}

export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/artists/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const a = (await getCatalog()).artistBySlug.get(slug);
  if (!a) return {};
  return {
    title: a.name,
    description: `${a.name}${a.imprintName ? ` · ${a.imprintName}` : ""} — ${a.songCount} songs on Squaredrum.`,
    openGraph: { images: a.portrait ? [img(a.portrait, 1080)] : [] },
  };
}

export default async function ArtistPage({ params }: PageProps<"/artists/[slug]">) {
  const { slug } = await params;
  const c = await getCatalog();
  const a = c.artistBySlug.get(slug);
  // Old links to artists who aren't in the catalogue go to the roster.
  if (!a) redirect("/artists");

  const albums = a.albumSlugs.map((s) => c.albumBySlug.get(s)!).filter(Boolean);
  const all = albums.flatMap((al) => al.songIds.map((id) => toRow(c.songById.get(id)!, c)));
  if (!all.length) notFound();
  const firstCover = leadCover(a, c);
  const photo = a.portrait ? img(a.portrait, 828) : sized(firstCover, 600);
  const imp = a.imprintSlug ? c.imprintBySlug.get(a.imprintSlug) : undefined;
  const media = await getArtistMedia(slug, all);
  if (media) return <MiniSite a={a} c={c} media={media} albums={albums} all={all} lyrics={LYRIC_LINES[slug] ?? []} />;

  return (
    <main>
      <header className="ahead">
        <div className="ahead-dark" />
        <div className="ahead-in wrap">
          <div className="ahead-copy">
            <nav className="crumbs mono" aria-label="Breadcrumb">
              <Link href="/artists">Artists</Link> /
            </nav>
            <div className="eyebrow mono imp-line">{[imp?.name, a.genre].filter(Boolean).join(" · ")}</div>
            <h1 className="display">{a.name}</h1>
            <div className="phead-meta">
              <PlayButton items={all} label="Play all" />
              <span className="chip">
                {a.songCount} songs · {albums.length} {albums.length === 1 ? "release" : "releases"}
              </span>
              {imp && (
                <Link className="chip" href={`/imprints/${imp.slug}`}>
                  {imp.name} →
                </Link>
              )}
              <FollowButton artistId={a.id} name={a.name} />
              <InstagramChip handle={a.instagram} name={a.name} />
              <DownloadsChip />
            </div>
            <ArtistOnAir slug={a.slug} />
          </div>
          {photo &&
            (a.portrait ? (
              <div className="split-photo">
                <img src={photo} alt={a.name} />
                <img src={photo} alt="" />
              </div>
            ) : (
              // No portrait (compilations): the album cover, square and whole, so its title isn't cropped.
              <div className="split-photo is-cover">
                <img src={photo} alt={a.name} />
              </div>
            ))}
        </div>
      </header>

      <section className="sec wrap">
        <StartHereSection slug={a.slug} all={all} />
        <div className="group-title" style={{ marginTop: 0 }}>
          <h2 className="display">Popular</h2>
          <span className="mono">Tap a song to play</span>
        </div>
        <TrackList rows={all.slice(0, 10)} />
      </section>

      <section className="sec wrap dark">
        <div className="group-title" style={{ marginTop: 0 }}>
          <h2 className="display">Discography</h2>
          <span className="mono">{albums.length} {albums.length === 1 ? "release" : "releases"}</span>
        </div>
        <div className="grid-albums">
          {albums.map((al) => (
            <ReleaseCard key={al.slug} album={al} c={c} />
          ))}
        </div>
      </section>
      <YouMightLike a={a} c={c} />
    </main>
  );
}

type MiniProps = { a: Artist; c: Catalog; media: ArtistMedia; albums: Album[]; all: Rows; lyrics: Line[] };

const VIDEO_KIND: Record<string, string> = { music_video: "Music video", lyric_video: "Lyric video", clip: "Clip" };

/**
 * The artist's own home: a full-screen opener from their "hero" photos, then
 * music, videos, the photo wall and their story. Used once an artist has a
 * photo set on the CDN (scripts/catalog/photos.mjs in the radio repo).
 */
function MiniSite({ a, c, media, albums, all, lyrics }: MiniProps) {
  const imp = a.imprintSlug ? c.imprintBySlug.get(a.imprintSlug) : undefined;
  const heroes = media.photos.filter((p) => p.role === "hero");
  const tall = heroes.find((p) => p.shape === "tall") ?? heroes[0] ?? media.photos[0];
  const wide = heroes.find((p) => p.shape === "wide") ?? tall;
  const gallery = media.photos.filter((p) => p.role === "gallery");
  const latest = albums[0];
  // The newest album with a Canvas loop, shown in the opener while their music plays.
  const canvas = albums.find((al) => al.canvas)?.canvas ?? null;
  const about = media.bio?.split(/\n\s*\n/).filter(Boolean) ?? [];
  const sections: [string, string][] = [
    ["music", "Music"],
    ...(media.videos.length ? [["videos", "Videos"] as [string, string]] : []),
    ...(gallery.length ? [["gallery", "Gallery"] as [string, string]] : []),
    ["about", "About"],
    ["releases", "Releases"],
  ];

  // What search engines read: this is a music artist, with these releases.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "MusicGroup",
    name: a.name,
    url: `${SITE_URL}/artists/${a.slug}`,
    ...(a.genre ? { genre: a.genre } : {}),
    ...(a.portrait ? { image: new URL(img(a.portrait, 1080), SITE_URL).href } : {}),
    ...(about[0] ? { description: about[0] } : {}),
    ...(a.instagram ? { sameAs: [instagramUrl(a.instagram)] } : {}),
    ...(imp ? { recordLabel: { "@type": "Organization", name: imp.name, url: `${SITE_URL}/imprints/${imp.slug}` } } : {}),
    album: albums.map((al) => ({ "@type": "MusicAlbum", name: al.title, url: `${SITE_URL}/releases/${al.slug}` })),
  };

  return (
    <main className="mini">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header className="mini-hero" data-artist={a.slug}>
        <picture>
          <source media="(min-width:761px)" srcSet={wide.srcSet} sizes="100vw" />
          <img src={tall.src} srcSet={tall.srcSet} sizes="100vw" alt={a.name} fetchPriority="high" />
        </picture>
        {canvas && <ArtistCanvas slug={a.slug} src={canvas} />}
        <div className="mini-hero-copy wrap">
          <nav className="crumbs mono" aria-label="Breadcrumb">
            <Link href="/artists">Artists</Link> /
          </nav>
          <div className="eyebrow mono">{[imp?.name, a.genre].filter(Boolean).join(" · ")}</div>
          <h1 className="display">{a.name}</h1>
          <div className="phead-meta">
            <PlayButton items={all} label="Play all" />
            <span className="chip" title={`${a.name} is an AI artist, a virtual persona created at Squaredrum`}>
              AI artist
            </span>
            <span className="chip">
              {a.songCount} songs · {albums.length} {albums.length === 1 ? "release" : "releases"}
            </span>
            <FollowButton artistId={a.id} name={a.name} />
            <InstagramChip handle={a.instagram} name={a.name} />
            <DownloadsChip />
          </div>
          <ArtistOnAir slug={a.slug} />
        </div>
      </header>

      <nav className="mini-nav mono" aria-label={`${a.name} sections`}>
        <div className="wrap">
          {sections.map(([id, label]) => (
            <a key={id} href={`#${id}`}>
              {label}
            </a>
          ))}
        </div>
      </nav>

      <section id="music" className="sec wrap mini-music">
        <StartHereSection slug={a.slug} all={all} />
        {latest && (
          <Link href={`/releases/${latest.slug}`} className="mini-latest">
            {latest.cover && <img src={sized(latest.cover, 600)!} alt="" />}
            <span className="mono">Latest release</span>
            <strong className="display">{latest.title}</strong>
            <span className="mono">{latest.songIds.length} songs →</span>
          </Link>
        )}
        <div>
          <div className="group-title" style={{ marginTop: 0 }}>
            <h2 className="display">Popular</h2>
            <span className="mono">Tap a song to play</span>
          </div>
          <TrackList rows={all.slice(0, 10)} />
        </div>
      </section>

      {lyrics.length > 0 && <LyricLine lines={lyrics} />}

      {media.videos.length > 0 && (
        <section id="videos" className="sec wrap dark">
          <div className="group-title" style={{ marginTop: 0 }}>
            <h2 className="display">Videos</h2>
            <span className="mono">{media.videos.length}</span>
          </div>
          <div className="mini-videos">
            {media.videos.map((v) => (
              <figure key={v.src}>
                <video src={v.src} poster={v.poster ?? undefined} controls playsInline preload="none" width={v.width} height={v.height} />
                <figcaption className="mono">
                  {v.title} · {VIDEO_KIND[v.kind] ?? "Video"}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {gallery.length > 0 && (
        <section id="gallery" className="sec wrap">
          <div className="group-title" style={{ marginTop: 0 }}>
            <h2 className="display">Gallery</h2>
            <span className="mono">{gallery.length} photos</span>
          </div>
          <Gallery photos={gallery} name={a.name} />
        </section>
      )}

      {(OWN_WORDS[a.slug]?.length ?? 0) > 0 && (
        <section className="sec wrap own-words">
          <div className="group-title" style={{ marginTop: 0 }}>
            <h2 className="display">{`In ${ownWordsPronoun(a.slug)} own words`}</h2>
            <span className="mono">{a.name}</span>
          </div>
          <dl>
            {OWN_WORDS[a.slug].map(({ q, a: answer }) => (
              <div key={q}>
                <dt className="mono">{q}</dt>
                <dd>{answer}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section id="about" className="sec wrap dark mini-about">
        <div className="eyebrow mono">About</div>
        <h2 className="display">{a.name}</h2>
        <div className="mini-about-text">
          {about.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          <p className="mini-ai">
            {a.name} is an AI artist: a virtual persona created at Squaredrum{imp ? ` and released on ${imp.name}` : ""}. The voice, images and
            music are made with AI tools and shaped by our team.
          </p>
          {imp && (
            <Link className="chip" href={`/imprints/${imp.slug}`}>
              More from {imp.name} →
            </Link>
          )}
        </div>
        {(media.glance.length > 0 || media.presskit) && (
          <aside className="mini-glance">
            {media.glance.length > 0 && (
              <>
                <div className="mono gold">At a glance</div>
                <dl>
                  {media.glance.map(([k, v]) => (
                    <div key={k}>
                      <dt className="mono">{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
            {media.presskit && (
              <a className="btn btn-gold" href={media.presskit.url} download>
                ↓ Download press kit <span className="mono">PDF · {Math.max(1, Math.round(media.presskit.bytes / 1e5) / 10)} MB</span>
              </a>
            )}
          </aside>
        )}
      </section>

      <section id="releases" className="sec wrap">
        <div className="group-title" style={{ marginTop: 0 }}>
          <h2 className="display">Releases</h2>
          <span className="mono">{albums.length}</span>
        </div>
        <div className="grid-albums">
          {albums.map((al) => (
            <ReleaseCard key={al.slug} album={al} c={c} />
          ))}
        </div>
      </section>

      <YouMightLike a={a} c={c} />
    </main>
  );
}
