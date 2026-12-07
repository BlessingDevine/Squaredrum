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

/**
 * The Square Series: the house compilations whose collection is called "… Square" (Lounge Square, Jazz Square,
 * Kingston Square…), one series per collection, newest first, volumes in release order. Shown in the same
 * listening room as FRSH, under its own tab. New Square collections join on their own.
 */
export function squareSeries(c: Catalog): (FrshSeries & { vols: string[] })[] {
  const groups = new Map<string, FrshSeries & { vols: string[]; rel: string[] }>();
  for (const al of c.albums) {
    if (!al.cover || !al.artistSlug || /\bFRSH\b/.test(al.title)) continue;
    const a = c.artistBySlug.get(al.artistSlug);
    if (!a || !/\bSquare$/.test(a.name)) continue;
    let g = groups.get(a.name);
    if (!g) {
      const word = a.name.replace(/\s+Square$/, "");
      g = { name: a.name, artistSlug: a.slug, line: a.genre ?? word, image: "", images: [], albums: [], songs: 0, released: "", vols: [], rel: [] };
      groups.set(a.name, g);
    }
    g.albums.push({ slug: al.slug, title: al.title, cover: sized(al.cover, 300)!, songs: al.songIds.length });
    g.rel.push(al.released);
    g.songs += al.songIds.length;
    if (al.released > g.released) g.released = al.released;
  }
  // "Pop Square III" → "Vol III"; "Afro Square Vol 2" → "Vol 2"; "Lounge Africa Vol I" stays as it is.
  const volName = (series: string, title: string) => {
    const rest = title.startsWith(series) ? title.slice(series.length).trim() : title;
    return /^([IVX]+|\d+)$/.test(rest) ? `Vol ${rest}` : rest || "Vol I";
  };
  for (const g of groups.values()) {
    const order = g.albums.map((al, i) => ({ al, rel: g.rel[i] }));
    order.sort((x, y) => x.rel.localeCompare(y.rel) || volume(x.al.title) - volume(y.al.title) || x.al.title.localeCompare(y.al.title));
    g.albums = order.map((o) => o.al);
    g.vols = g.albums.map((al) => volName(g.name, al.title));
    g.images = g.albums.map((al) => sized(c.albumBySlug.get(al.slug)!.cover, 600)!);
    g.image = g.images[0];
  }
  return [...groups.values()]
    .map(({ rel: _rel, ...g }) => g)
    .sort((x, y) => y.released.localeCompare(x.released) || x.name.localeCompare(y.name));
}
