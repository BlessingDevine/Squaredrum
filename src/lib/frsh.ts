import { type Catalog, sized } from "@/lib/catalog";

/** One series of the FRSH line (Afro FRSH, R&B FRSH Ladies Edition…) with its volumes in order. */
export type FrshSeries = {
  name: string;
  /** The collection's own page (an R&B edition shares it with its sister edition). */
  artistSlug: string;
  line: string;
  /** Vol I's cover, the front of the stack (the browser then picks a different front each visit). */
  image: string;
  /** Every volume's cover at card size, in volume order (FrshGrid rotates which one is in front). */
  images: string[];
  albums: { slug: string; title: string; cover: string; songs: number }[];
  songs: number;
  released: string;
};

/** "R&B FRSH Ladies Edition Vol II" → "R&B FRSH Ladies Edition". */
const seriesOf = (title: string) => title.replace(/\s+(Vol\.?|Volume)\s+[IVX\d]+$/i, "").trim();
const ROMAN: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10 };
const volume = (title: string) => {
  const v = title.match(/\s([IVX]+|\d+)$/)?.[1] ?? "";
  return /^\d+$/.test(v) ? Number(v) : (ROMAN[v] ?? 0);
};

/**
 * The FRSH Series: every album with "FRSH" in its title, grouped by series (each R&B edition is a series
 * of its own), newest series first, volumes in order. New FRSH volumes and series join on their own.
 */
export function frshSeries(c: Catalog): FrshSeries[] {
  const groups = new Map<string, FrshSeries>();
  for (const al of c.albums) {
    if (!/\bFRSH\b/.test(al.title) || !al.cover || !al.artistSlug) continue;
    const name = seriesOf(al.title);
    let g = groups.get(name);
    if (!g) {
      const a = c.artistBySlug.get(al.artistSlug);
      // The series' own genre ("Reggae FRSH" → Reggae, though its label files it under Dancehall);
      // the collection's genre when it says more ("Afro FRSH" → Afrobeats).
      const word = name.split(/\s+FRSH\b/)[0];
      const line = a?.genre?.toLowerCase().startsWith(word.toLowerCase()) ? a.genre : word;
      g = { name, artistSlug: al.artistSlug, line, image: "", images: [], albums: [], songs: 0, released: "" };
      groups.set(name, g);
    }
    g.albums.push({ slug: al.slug, title: al.title, cover: sized(al.cover, 300)!, songs: al.songIds.length });
    g.songs += al.songIds.length;
    if (al.released > g.released) g.released = al.released;
  }
  for (const g of groups.values()) {
    g.albums.sort((x, y) => volume(x.title) - volume(y.title));
    g.images = g.albums.map((al) => sized(c.albumBySlug.get(al.slug)!.cover, 600)!);
    g.image = g.images[0];
  }
  // Newest collection first, its editions side by side (newest edition first).
  const latest = new Map<string, string>();
  for (const g of groups.values()) if (g.released > (latest.get(g.artistSlug) ?? "")) latest.set(g.artistSlug, g.released);
  return [...groups.values()].sort(
    (x, y) =>
      latest.get(y.artistSlug)!.localeCompare(latest.get(x.artistSlug)!) ||
      x.artistSlug.localeCompare(y.artistSlug) ||
      y.released.localeCompare(x.released) ||
      x.name.localeCompare(y.name),
  );
}
