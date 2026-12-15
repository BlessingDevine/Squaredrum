import type { Metadata } from "next";
import { PosterHero } from "@/components/poster-hero";
import { getCatalog } from "@/lib/catalog";
import { heroSlides } from "@/lib/hero-slides";
import "./hero-logo.css";

/** Sample for Robert (Dec 2026): the live Swiss poster hero with the squaredrum logo built in. Private: not linked, not indexed. */
export const revalidate = 60;
export const metadata: Metadata = { title: "Hero sample · logo", robots: { index: false, follow: false } };

export default async function HeroLogoSample() {
  const slides = heroSlides(await getCatalog());
  return (
    <main>
      <PosterHero slides={slides} logo />
    </main>
  );
}
