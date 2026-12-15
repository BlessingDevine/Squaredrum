/**
 * Universal search: one box, results grouped as artists, songs, albums and genres.
 *
 * KEEP IN STEP: this file is copied word for word into both repos
 * (squaredrum/src/lib/search.ts and gosquare-app/src/lib/search.ts), so the
 * site and the app find and rank the same things. Change one, copy it to the
 * other. It has no imports on purpose; each repo maps its own catalogue into
 * `SearchItem`s (site: lib/site-search.ts, app: lib/app-search.ts).
 *
 * Matching ignores case and accents, so "cafe" finds "Café", "sao" finds
 * "São", "kalbim" finds "Kalbım", "nina" finds "Niña" and "strasse" finds
 * "Straße". Every word typed has to match the start of a word somewhere in the
 * item (its name or its extra text, e.g. a song's artist and album), so
 * "lea love" finds Lea Babi's songs with "Love" in the title.
 */

export type SearchItem<T> = {
  /** What it is called: the artist's name, the song's or album's title, the genre. */
  name: string;
  /** Other words it should be found by (a song's artist and album, an album's artist…). */
  extra?: string;
  /** Tie-break between equal matches: bigger first (song count, etc.). */
  weight?: number;
  value: T;
};

export type SearchIndex<T> = { name: string; nameWords: string[]; allWords: string[]; weight: number; value: T }[];

/** Letters NFD can't take apart into a base letter + accent. */
const SPECIAL: Record<string, string> = {
  ı: "i",
  ø: "o",
  æ: "ae",
  œ: "oe",
  ß: "ss",
  đ: "d",
  ð: "d",
  ł: "l",
  þ: "th",
  "’": "",
  "'": "",
};

/** Case- and accent-free search key: runs of letters/digits (any script) joined by single spaces. */
export function foldText(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[ıøæœßđðłþ’']/g, (ch) => SPECIAL[ch] ?? ch)
    .replace(/&/g, " and ")
    // Spaces and punctuation (ASCII, Latin-1, general and CJK) split words. No \p{…} classes: the app's Hermes engine.
    .replace(/[\s!-/:-@[-`{-~ -¿×÷ -⁯　-〿]+/g, " ")
    .trim();
}

export function buildIndex<T>(items: SearchItem<T>[]): SearchIndex<T> {
  return items.map((it) => {
    const name = foldText(it.name);
    const all = it.extra ? `${name} ${foldText(it.extra)}` : name;
    return { name, nameWords: name.split(" "), allWords: all.split(" "), weight: it.weight ?? 0, value: it.value };
  });
}

const hasWordStarting = (list: string[], w: string) => list.some((x) => x.startsWith(w));

/**
 * How well one item matches; 0 = not at all. Best first: the exact name; a name that starts with the
 * query as whole words ("love" → "Love Like"); the query as whole words inside the name ("reggae" →
 * "Dancehall · Reggae"); a name that starts with it ("reggae" → "Reggaeton"); a word in the name that
 * starts with it; every typed word starting a word of the name; the query inside the name; and last,
 * every typed word starting a word anywhere (name + extra: "lea love" → a Lea Babi song with Love in it).
 */
function score(e: SearchIndex<unknown>[number], q: string, words: string[]): number {
  const { name } = e;
  if (name === q) return 100;
  const whole = ` ${name} `.includes(` ${q} `);
  if (whole && name.startsWith(q)) return 90;
  if (whole) return 75;
  if (name.startsWith(q)) return 70;
  if (name.includes(` ${q}`)) return 60;
  if (words.every((w) => hasWordStarting(e.nameWords, w))) return 55;
  if (q.length >= 3 && name.includes(q)) return 40;
  if (words.every((w) => hasWordStarting(e.allWords, w))) return 30;
  return 0;
}

/** The best `limit` matches for `query`, best first. Fewer than 2 characters finds nothing. */
export function searchIndex<T>(index: SearchIndex<T>, query: string, limit: number): T[] {
  const q = foldText(query);
  if (q.length < 2) return [];
  const words = q.split(" ");
  const hits: { s: number; w: number; n: number; v: T }[] = [];
  for (const e of index) {
    const s = score(e, q, words);
    if (s) hits.push({ s, w: e.weight, n: e.name.length, v: e.value });
  }
  hits.sort((a, b) => b.s - a.s || b.w - a.w || a.n - b.n);
  return hits.slice(0, limit).map((h) => h.v);
}

/** How many of each group a search shows. */
export const SEARCH_LIMITS = { artists: 12, albums: 12, songs: 40, genres: 8 } as const;

/** One genre result: its name, and the label page it opens (the label that owns most of it). */
export type GenreHit = { genre: string; imprintSlug: string; imprintName: string };

/**
 * Genres each label is also found by. The catalogue gives a label one genre (imprints.primary_genre:
 * "Dancehall"), while squaredrum.com shows a longer one (site.ts IMPRINTS: "Dancehall · Reggae").
 * Listing the extra names here, in the shared file, makes both platforms find the same genres.
 */
export const LABEL_GENRES: Record<string, string[]> = {
  elemental: ["Lofi", "Lounge", "Chill"],
  "island-fyah-ent": ["Dancehall", "Reggae"],
  "piano-nation": ["Amapiano", "Afro House"],
  sembora: ["Zouk", "Kompa", "Kizomba", "Afro-Caribbean"],
  "serenity-soundz": ["Healing Music", "Jazz"],
  "velvet-noir-records": ["R&B", "Soul"],
  "waivy-records": ["EDM", "House"],
};

/**
 * The genres to search: every label's genres (its own, split at "·", plus LABEL_GENRES), and each
 * artist's own genre (Afro-Pop, Bossa Nova…) pointed at the label with the most artists in that
 * genre. A label's own genre always opens that label. The same genre written twice (any case or
 * accents) is one entry.
 */
export function collectGenres(
  imprints: { slug: string; name: string; genre: string }[],
  artists: { genre: string | null; imprintSlug: string | null }[],
): SearchItem<GenreHit>[] {
  const byKey = new Map<string, { genre: string; label: boolean; votes: Map<string, number> }>();
  const add = (genre: string, slug: string, label: boolean) => {
    const g = genre.trim();
    const key = foldText(g);
    if (!key) return;
    const cur = byKey.get(key) ?? { genre: g, label, votes: new Map<string, number>() };
    if (label && !cur.label) {
      cur.genre = g;
      cur.label = true;
    }
    cur.votes.set(slug, (cur.votes.get(slug) ?? 0) + (label ? 1000 : 1));
    byKey.set(key, cur);
  };
  for (const i of imprints) {
    const own = new Set([...(i.genre ?? "").split("·"), ...(LABEL_GENRES[i.slug] ?? [])].map((g) => g.trim()).filter(Boolean));
    for (const g of own) add(g, i.slug, true);
  }
  for (const a of artists) if (a.genre && a.imprintSlug) add(a.genre, a.imprintSlug, false);
  const nameOf = new Map(imprints.map((i) => [i.slug, i.name]));
  const out: SearchItem<GenreHit>[] = [];
  for (const { genre, votes } of byKey.values()) {
    const [slug, n] = [...votes].sort((a, b) => b[1] - a[1])[0];
    const imprintName = nameOf.get(slug);
    if (!imprintName) continue;
    out.push({ name: genre, extra: imprintName, weight: n, value: { genre, imprintSlug: slug, imprintName } });
  }
  return out;
}
