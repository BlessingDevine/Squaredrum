import type { Metadata } from "next";
import { SiteSearch } from "@/components/site-search";
import { getCatalog } from "@/lib/catalog";
import { searchCatalog } from "@/lib/site-search";

export const metadata: Metadata = { title: "Search", description: "Find any Squaredrum artist, song, album or genre." };

/** squaredrum.com/search?q=…: one box for artists, songs, albums and genres. The first results come with the page. */
export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").slice(0, 100);
  const c = await getCatalog();
  return (
    <main>
      {/* Dark band like the other rebuilt pages (Dec 2026); the box sits on its lower edge. Kept short so on a
          phone the box is still on the first screen. */}
      <header className="srch-hero">
        <div className="wrap">
          <h1 className="display srch-title">
            Find <span>it.</span>
          </h1>
          <p className="srch-lede">
            Artists, songs, albums and genres: {c.songs.length.toLocaleString("en-US")} songs from {c.artists.length} voices and collections.
          </p>
        </div>
      </header>
      <section className="sec wrap srch">
        <SiteSearch
          initialQuery={q}
          initial={q ? searchCatalog(c, q) : null}
          imprints={c.imprints.map((i) => ({ slug: i.slug, name: i.name, genre: i.genre }))}
        />
      </section>
    </main>
  );
}
