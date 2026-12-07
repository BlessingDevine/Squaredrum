import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PassportHero, PosterHero, ReceiverHero } from "@/components/hero-samples";
import { getCatalog } from "@/lib/catalog";
import { heroSlides } from "@/lib/hero-slides";
import "./heroes.css";

/** Three hero design samples for Robert to compare (Dec 2026). Private: not linked, not indexed. */
const STYLES = {
  poster: { label: "A · Swiss poster", Hero: PosterHero },
  receiver: { label: "B · Hi-fi receiver", Hero: ReceiverHero },
  passport: { label: "C · Passport", Hero: PassportHero },
} as const;

export const revalidate = 60;
export const metadata: Metadata = { title: "Hero samples", robots: { index: false, follow: false } };
export const generateStaticParams = () => Object.keys(STYLES).map((style) => ({ style }));

export default async function HeroSample({ params }: PageProps<"/lab/heroes/[style]">) {
  const { style } = await params;
  const pick = STYLES[style as keyof typeof STYLES];
  if (!pick) notFound();
  const slides = heroSlides(await getCatalog());
  return (
    <main>
      <pick.Hero slides={slides} />
      <nav className="lab-switch mono" aria-label="Hero samples">
        <span>Hero samples</span>
        {Object.entries(STYLES).map(([k, v]) => (
          <Link key={k} href={`/lab/heroes/${k}`} className={k === style ? "on" : ""}>
            {v.label}
          </Link>
        ))}
      </nav>
    </main>
  );
}
