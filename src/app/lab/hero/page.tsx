import type { Metadata } from "next";
import Link from "next/link";
import { GlassHero } from "@/components/glass-hero";
import { getCatalog } from "@/lib/catalog";
import { heroSlides } from "@/lib/hero-slides";

// A private preview of the glass home hero, to compare with the live one before it replaces it.
export const metadata: Metadata = { title: "Hero preview", robots: { index: false, follow: false } };
export const revalidate = 60;

export default async function HeroLab() {
  const c = await getCatalog();
  return (
    <>
      <GlassHero slides={heroSlides(c)} />
      <section className="sec wrap">
        <p className="mono" style={{ color: "var(--mute)" }}>
          Preview only · <Link href="/">compare with the live home page →</Link>
        </p>
      </section>
    </>
  );
}
