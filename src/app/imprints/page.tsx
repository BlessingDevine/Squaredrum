import type { Metadata } from "next";
import { ImprintIndex, ImprintStage, type StageImprint } from "@/components/imprint-stage";
import { getCatalog, sized } from "@/lib/catalog";

export const revalidate = 300;
export const metadata: Metadata = { title: "Imprints", description: "Eighteen imprints, one house — every sound has a home at Squaredrum." };

export default async function Imprints() {
  const c = await getCatalog();
  const imprints: StageImprint[] = c.imprints.map((m) => ({
    slug: m.slug,
    name: m.name,
    genre: m.genre,
    cover: sized(m.cover, 600),
    big: sized(m.cover, "full"),
  }));
  return (
    <main className="is-page">
      <ImprintStage imprints={imprints} />
      <ImprintIndex imprints={imprints} />
    </main>
  );
}
