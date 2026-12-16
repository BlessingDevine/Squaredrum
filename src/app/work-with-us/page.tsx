import type { Metadata } from "next";
import Link from "next/link";
import { CountUp } from "@/components/count-up";
import { WorkHero } from "@/components/work-stage";
import { getCatalog, songsLabel } from "@/lib/catalog";
import { CONTACT_EMAIL } from "@/lib/config";
import { heroSlides } from "@/lib/hero-slides";
import { img } from "@/lib/img";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "Work with us",
  description: "Work with Squaredrum's AI artists and influencers to promote, hype, educate and entertain — always openly AI.",
};

// The four ways, after the reference (Dec 2026). Each opens to an artist photo, a line and a contact button.
const WAYS = [
  { title: "Promote", kind: "Brand campaign", head: "Put your product in a music video.", text: "An artist introduces your product in a short film. The same song runs through the launch video and a series of social posts.", cta: "Plan a campaign", topic: "Brand campaign", artist: "lea-babi" },
  { title: "Hype", kind: "Product launch", head: "Give your countdown a hook.", text: "Start with a few seconds of an original chorus. Reveal a little more with each teaser, then drop the full song on launch day.", cta: "Plan a launch", topic: "Launch & hype", artist: "alina-carisma" },
  { title: "Educate", kind: "Learning series", head: "Turn a lesson into a song.", text: "For a classroom, a nonprofit or a product tutorial, an artist can demonstrate each step and repeat the key idea in the chorus.", cta: "Discuss a lesson", topic: "Education", artist: "litha-flow" },
  { title: "Entertain", kind: "Original series", head: "Give fans a recurring show.", text: "Build a series around a virtual artist. Invite fans to suggest a theme, then turn their ideas into a skit or a new performance.", cta: "Develop a show", topic: "Entertainment", artist: "lunah" },
];

const STEPS = [
  ["Share your brief", "Tell us who you're trying to reach and what you want them to do."],
  ["Choose a voice", "We suggest an artist whose sound, style and personality fit your audience."],
  ["Make it together", "Our producers, writers and visual team create the music and content for your launch."],
];

export default async function WorkWithUs() {
  const c = await getCatalog();
  const slides = heroSlides(c);
  const photo = (slug: string) => {
    const p = c.artistBySlug.get(slug)?.portrait;
    return p ? img(p, 828) : null;
  };
  return (
    <main className="wk-page">
      <WorkHero slides={slides} />

      <div className="wk-stats">
        <div className="wk-stat">
          <CountUp value={songsLabel(c)} />
          <span>Songs</span>
        </div>
        <div className="wk-stat">
          <CountUp value={String(c.imprints.length)} />
          <span>Imprints</span>
        </div>
        <div className="wk-stat">
          <CountUp value={String(c.voices.length)} />
          <span>Artists</span>
        </div>
        <div className="wk-stat">
          <CountUp value={String(c.channels.length)} />
          <span>24/7 channels</span>
        </div>
      </div>

      <section className="wk-ways" aria-label="Ways to work with us">
        {WAYS.map((w, k) => {
          const pic = photo(w.artist);
          return (
            <details key={w.title} className="wk-way" name="ways" open={k === 0}>
              <summary>
                <h2>{w.title}</h2>
                <span className="wk-kind">{w.kind}</span>
                <span className="wk-plus" aria-hidden="true">
                  +
                </span>
              </summary>
              <div className="wk-body">
                {pic ? <img src={pic} alt="" loading="lazy" /> : <span />}
                <div>
                  <h3>{w.head}</h3>
                  <p>{w.text}</p>
                  <Link className="wk-cta" href={`/contact?topic=${encodeURIComponent(w.topic)}`}>
                    {w.cta} <span aria-hidden="true">↗</span>
                  </Link>
                </div>
              </div>
            </details>
          );
        })}
      </section>

      <section className="wk-steps" aria-label="How it works">
        {STEPS.map(([t, d], k) => (
          <div key={t}>
            <span>0{k + 1}</span>
            <h3>{t}</h3>
            <p>{d}</p>
          </div>
        ))}
      </section>

      <section className="wk-close">
        <img src="/about/studio-1440.jpg" srcSet="/about/studio-960.jpg 960w, /about/studio-1440.jpg 1440w" sizes="100vw" alt="" loading="lazy" />
        <h2>
          Openly <span>AI.</span>
        </h2>
        <p>Every Squaredrum artist is an AI persona directed by people. We label every collaboration so your audience knows who they&apos;re hearing.</p>
        <a className="wk-mail" href={`mailto:${CONTACT_EMAIL}`}>
          {CONTACT_EMAIL} <span aria-hidden="true">↗</span>
        </a>
      </section>
    </main>
  );
}
