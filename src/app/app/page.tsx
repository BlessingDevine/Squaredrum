import type { Metadata } from "next";
import Link from "next/link";
import { AppPhones } from "@/components/app-stage";
import { DrumrollForm } from "@/components/forms";
import { getCatalog, songsLabel } from "@/lib/catalog";
import { APP_STORE_URL, GOOGLE_PLAY_URL } from "@/lib/config";
import { img } from "@/lib/img";
import { seededShuffle } from "@/lib/seeded";
import { dayKey } from "@/lib/site";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "GoSquare — the free music app",
  description:
    "GoSquare, the free music app from SQUAREDRUM, is out now on iPhone and Android: every album, live radio channels, Canvas and lyrics. No ads, no subscription.",
  openGraph: { images: ["/gosquare/player-800.jpg"] },
};

// gosquare.app forwards here. Live on the App Store (since Nov 19, 2026) and Google Play. The App Store's
// Support URL is /gosquare (a different page); leave that one where it is.
// Rebuilt Dec 2026 after the reference Robert liked: fanned phones, a features list, Drumroll with three artists.
const FEATURES = [
  ["Every album, free", "Play any song on demand. Start with the latest Friday releases or revisit an album from any SQUAREDRUM imprint."],
  ["Live radio, all day", "Pick a Musicsquare Radio channel, from Amapiano to Country. Everyone tuned in hears the same song at the same time."],
  ["Canvas and lyrics", "Watch the artwork move with the song. Follow the lyrics as they scroll, or tap a line to jump straight to it."],
  ["One library across devices", "Sign in with your email to keep your likes and playlists in sync between the app and squaredrum.com."],
  ["Offline listening", "Download up to 20 songs a week to your phone and play them without a connection."],
  ["Lock screen controls", "Keep listening when you switch apps or lock your phone. Control playback from the lock screen."],
];

export default async function AppPage() {
  const c = await getCatalog();
  const faces = seededShuffle(c.voices.filter((a) => a.portrait), `app:${dayKey()}`).slice(0, 3);
  return (
    <main>
      <header className="ap-hero">
        <div className="ap-hero-in wrap">
          <div>
            <img className="ap-mark" src="/brand/gosquare-wordmark.png" alt="GoSquare" />
            <h1 className="ap-title display">
              Your music.<span>Anywhere.</span>
            </h1>
            <p className="ap-lede">
              Take all {songsLabel(c)} SQUAREDRUM songs and {c.channels.length} live radio channels with you. Free on iPhone and
              Android, with no ads or subscription.
            </p>
            {/* Scan from a computer, tap on a phone. */}
            <div className="ap-stores">
              <a className="ap-store" href={APP_STORE_URL} target="_blank" rel="noopener">
                <img src="/gosquare/app-store-qr.svg" alt="" width={72} height={72} />
                <span>
                  Download on the<b>App Store ↗</b>
                </span>
              </a>
              <a className="ap-store" href={GOOGLE_PLAY_URL} target="_blank" rel="noopener">
                <img src="/gosquare/google-play-qr.svg" alt="" width={72} height={72} />
                <span>
                  Get it on<b>Google Play ↗</b>
                </span>
              </a>
            </div>
            {/* gosquare.app forwards here, so this is how a computer user finds the browser version. */}
            <Link className="ap-web" href="/releases">
              Listen in your browser ↗
            </Link>
          </div>
          <AppPhones />
        </div>
      </header>

      <section className="sec wrap">
        <div className="ap-built">
          <h2 className="display">
            Built for <br className="br-d" />
            listening.
          </h2>
          <div className="ap-list">
            {FEATURES.map(([t, d], i) => (
              <details key={t} name="features" open={i === 0}>
                <summary>{t}</summary>
                <p>{d}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="sec ap-drum">
        <div className="ap-drum-in wrap">
          <div>
            <h2 className="display">Hear it first.</h2>
            <p>Get new albums, an artist spotlight and SQUAREDRUM news in your inbox every Friday.</p>
            <DrumrollForm source="app" tone="dark" />
          </div>
          <div className="ap-fanned" aria-hidden="true">
            {faces.map((a) => (
              <img key={a.slug} src={img(a.portrait!, 640)} alt="" loading="lazy" />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
