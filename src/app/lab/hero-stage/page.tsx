import type { Metadata } from "next";
import { StageHero } from "@/components/stage-hero";
import { getCatalog } from "@/lib/catalog";
import { heroSlides } from "@/lib/hero-slides";
import "./hero-stage.css";

/** Sample for Robert (Dec 2026): the "stage" hero after his reference. Private: not linked, not indexed. */
export const revalidate = 60;
export const metadata: Metadata = { title: "Hero sample · stage", robots: { index: false, follow: false } };

export default async function HeroStageSample() {
  const slides = heroSlides(await getCatalog(), { all: true });
  return (
    <main>
      <StageHero slides={slides} />
    </main>
  );
}
