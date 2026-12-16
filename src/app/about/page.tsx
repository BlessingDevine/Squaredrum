import type { Metadata } from "next";
import Link from "next/link";
import { AboutPlay } from "@/components/about-play";
import { CountUp } from "@/components/count-up";
import { getCatalog, songsLabel, type Catalog } from "@/lib/catalog";
import { APP_STORE_URL, GOOGLE_PLAY_URL, RADIO_URL } from "@/lib/config";
import { img } from "@/lib/img";
import { toRow } from "@/lib/rows";
import "@/components/about-page.css";

export const revalidate = 300;
export const metadata: Metadata = { title: "About", description: "Squaredrum pioneers music made by AI creativity and refined by human craftsmanship." };

const CRAFT = [
  [
    "Sound design",
    "A close, dry vocal can put a singer right beside you. A longer reverb can put them at the far end of a room. Our sound designers choose the textures and spaces that give each artist a distinct sound.",
  ],
  [
    "Mixing",
    "Our engineers balance the voice, instruments and rhythm. They shape the tone, control the dynamics and place each part in the stereo field so the details come through.",
  ],
  [
    "Mastering",
    "Our mastering specialists refine the overall tone and level of each mix so the songs sit comfortably alongside one another on an album or a radio channel.",
  ],
  [
    "Producer review",
    "Producers listen to the finished track in the context of the artist’s other work. They decide what needs another pass and when the record is ready to release.",
  ],
];

// One song each from a spread of the roster; the first is also the hero preview.
const PICKS: [string, string][] = [
  ["lea-babi", "SOS"],
  ["litha-flow", "Nna Ke Sharp!"],
  ["sadie-colton", "Already Winning"],
  ["knox-havoc", "Blame Me Later"],
  ["deejay-zethu", "Ndim Lo!"],
];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

function pickSongs(c: Catalog) {
  return PICKS.flatMap(([slug, title]) => {
    const a = c.artistBySlug.get(slug);
    if (!a) return [];
    const mine = c.songs.filter((s) => s.artistSlug === slug);
    const song = mine.find((s) => norm(s.title) === norm(title)) ?? mine[0];
    return song ? [{ slug, name: a.name, portrait: a.portrait, row: toRow(song, c) }] : [];
  });
}

export default async function About() {
  const c = await getCatalog();
  const picks = pickSongs(c);
  const lead = picks[0];
  return (
    <main className="ab-page">
      <header className="ab-hero">
        <img
          className="ab-hero-photo"
          src="/about/studio-1440.jpg"
          srcSet="/about/studio-960.jpg 960w, /about/studio-1440.jpg 1440w"
          sizes="(max-width:740px) 100vw, 62vw"
          alt="A mix engineer at the console, with Lea Babi on the studio screen"
        />
        <div className="ab-hero-copy wrap">
          <h1 className="ab-title">
            AI creativity.
            <br />
            <span>Human craft.</span>
          </h1>
          <p className="ab-lede">
            Our virtual artists perform the songs. Producers, sound designers and engineers shape every song, from the first melody to the final
            master.
          </p>
          <div className="ab-actions">
            <a className="ab-btn gold" href="#studio">
              Inside the studio ↓
            </a>
            <Link className="ab-btn" href="/artists">
              Our artists ↗
            </Link>
          </div>
        </div>
        {lead && (
          <AboutPlay row={lead.row} className="ab-preview">
            <span>
              <b>
                {lead.name} · {lead.row.title}
              </b>
              <small>Play the song</small>
            </span>
          </AboutPlay>
        )}
        <div className="ab-stats wrap">
          {[
            [songsLabel(c), "Songs"],
            [String(c.imprints.length), "Imprints"],
            [String(c.voices.length), "Artists"],
            [String(c.channels.length), "Live channels, on air 24/7"],
          ].map(([n, label]) => (
            <div className="ab-stat" key={label}>
              <CountUp value={n} />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </header>

      <section className="ab-studio wrap" id="studio">
        <div>
          <h2 className="ab-h2">
            Inside
            <br />
            the studio.
          </h2>
          <p>
            Our founder saw a place for AI in the recording studio. Squaredrum grew from the idea that a producer could take an AI-generated
            melody or vocal and build a record around it.
          </p>
          <p>
            Today, AI generates compositions, melodies and vocal performances for our virtual artists. Our creative team develops each
            artist’s identity and decides how each record should sound.
          </p>
        </div>
        <div className="ab-steps">
          {CRAFT.map(([t, d], i) => (
            <details key={t} name="craft" open={i === 0}>
              <summary>
                <em>0{i + 1}</em>
                {t}
              </summary>
              <p>{d}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="ab-music wrap">
        <div className="ab-head">
          <h2 className="ab-h2">
            Hear the <span>artists.</span>
          </h2>
          <Link className="ab-btn" href="/artists">
            All artists ↗
          </Link>
        </div>
        <div className="ab-cards">
          {picks.map((p) => (
            <div className="ab-card" key={p.slug}>
              <div className="ab-card-media">
                <Link href={`/artists/${p.slug}`} className="ab-card-photo" tabIndex={-1} aria-hidden="true">
                  {p.portrait && <img src={img(p.portrait, 640)} alt="" loading="lazy" />}
                </Link>
                <AboutPlay row={p.row} className="ab-card-play" />
              </div>
              <Link href={`/artists/${p.slug}`} className="ab-card-name">
                {p.name}
              </Link>
              <small>{p.row.title}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="ab-ways wrap">
        <h2 className="ab-h2">
          One house. <span>Three ways in.</span>
        </h2>
        <div className="ab-three">
          <article>
            <img src="/brand/squaredrum-horizontal-dark.svg" alt="Squaredrum" />
            <p>
              Explore the sounds of our {c.imprints.length} imprints. Meet the artists, browse their releases and find a sound for your next
              collaboration.
            </p>
            <Link href="/imprints">Explore the imprints ↗</Link>
          </article>
          <article>
            <img src="/brand/musicsquare-radio-logo.svg" alt="Musicsquare Radio" />
            <p>
              Choose from {c.channels.length} live channels, from Afrobeats to country. Everyone on the same channel hears the same song at the
              same moment. No sign-up required.
            </p>
            <a href={RADIO_URL} target="_blank" rel="noopener">
              Listen live ↗
            </a>
          </article>
          <article>
            <img className="ab-gs" src="/brand/gosquare-wordmark.png" alt="GoSquare" />
            <p>Play any song or album on demand. Save your favourites to playlists, follow the lyrics and switch to live radio whenever you like.</p>
            <a href="#gosquare">Get the app ↓</a>
          </article>
        </div>
        <p className="ab-note">Listening is free. One account works across all three and unlocks up to 20 free downloads a week.</p>
      </section>

      <section className="ab-app" id="gosquare">
        <div className="ab-app-in wrap">
          <div>
            <h2 className="ab-h2">
              Take the house
              <br />
              <span>with you.</span>
            </h2>
            <p>Take the whole catalogue with you, including every new release and all {c.channels.length} live channels.</p>
            <div className="ab-qrs">
              <a href={APP_STORE_URL} target="_blank" rel="noopener">
                <img src="/gosquare/app-store-qr.svg" alt="Scan for the App Store" />
                App Store ↗
              </a>
              <a href={GOOGLE_PLAY_URL} target="_blank" rel="noopener">
                <img src="/gosquare/google-play-qr.svg" alt="Scan for Google Play" />
                Google Play ↗
              </a>
            </div>
            <Link className="ab-link" href="/app">
              Explore GoSquare ↗
            </Link>
          </div>
          <div className="ab-phones" aria-hidden="true">
            <img src="/gosquare/home-400.jpg" alt="" loading="lazy" />
            <img src="/gosquare/player-400.jpg" alt="" loading="lazy" />
            <img src="/gosquare/radio-400.jpg" alt="" loading="lazy" />
          </div>
        </div>
      </section>
    </main>
  );
}
