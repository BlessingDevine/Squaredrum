import type { Metadata } from "next";
import { ContactForm } from "@/components/forms";
import { CONTACT_EMAIL, CONTACT_PHONE, RADIO_URL, SOCIAL } from "@/lib/config";
import { TOPICS } from "@/lib/site";
import "./contact-page.css";

export const metadata: Metadata = { title: "Contact", description: "Get in touch with SQUAREDRUM Records — artist collaborations, press and everything else.", alternates: { canonical: "/contact" } };

// Dec 2026, after the reference Robert liked: the studio photo with "Say hello." and the ways to reach us on the
// left, the form on a cream panel on the right; one screen on desktop.
export default async function Contact({ searchParams }: PageProps<"/contact">) {
  const { topic } = await searchParams;
  const preset = typeof topic === "string" && TOPICS.includes(topic) ? topic : undefined;
  return (
    <main className="ct">
      <header className="ct-side">
        <img
          className="ct-photo"
          src="/about/studio-960.jpg"
          srcSet="/about/studio-600.jpg 600w, /about/studio-960.jpg 960w, /about/studio-1440.jpg 1440w"
          sizes="(max-width:900px) 100vw, 46vw"
          alt=""
        />
        <div className="ct-side-in">
          <h1 className="ct-title display">
            Say<span>hello.</span>
          </h1>
          <div className="ct-reach">
            <a className="ct-email" href={`mailto:${CONTACT_EMAIL}`}>
              {CONTACT_EMAIL} ↗
            </a>
            <a className="ct-phone" href={`tel:${CONTACT_PHONE.replace(/[^+\d]/g, "")}`}>
              {CONTACT_PHONE}
            </a>
            <nav className="ct-links" aria-label="Elsewhere">
              <a href={RADIO_URL}>Radio ↗</a>
              <a href={SOCIAL.instagram}>Instagram</a>
              <a href={SOCIAL.youtube}>YouTube</a>
              <a href={SOCIAL.x}>X</a>
              <a href={SOCIAL.tiktok}>TikTok</a>
            </nav>
          </div>
        </div>
      </header>
      <section className="ct-form">
        <div className="ct-form-in">
          <h2 className="display">Get in touch.</h2>
          <p className="ct-sub">What would you like to ask the SQUAREDRUM team?</p>
          <ContactForm topic={preset} />
        </div>
      </section>
    </main>
  );
}
