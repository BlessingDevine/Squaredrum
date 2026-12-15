/**
 * Artists with a large hero photo in public/roster/hero (up to 1920x2400), made from the originals in LABELS by
 * musicsquareradio-2026 `node scripts/roster-portraits.mjs --hero ~/Sites/squaredrum/public/roster/hero`.
 * Anyone missing here falls back to the 960x1200 card photo. Re-run the script and update this list when a photo changes.
 */
export const HERO_PHOTOS = new Set([
  "alina-carisma",
  "apex",
  "ash-revenant",
  "bantan",
  "blaq-habitat",
  "cedar-line",
  "crimson-union",
  "deejay-zethu",
  "dusk-cannon",
  "elkana",
  "fizz",
  "hollow-district",
  "iron-mirage",
  "j-cruz",
  "knox-havoc",
  "lea-babi",
  "litha-flow",
  "lucas-meno",
  "lucid-arrows",
  "lumi-astra",
  "lunah",
  "lune-skylar",
  "luv-tonez",
  "neilly-storm",
  "neka",
  "noah-rust",
  "nova-liyah",
  "pala",
  "riven-cole",
  "sadie-colton",
  "saka",
  "sanza-benito",
  "steel-vandal",
  "temba-marisol",
  "thando-keys",
  "throne-static",
  "vegah-riot",
  "virgo-dunstan",
  "vxnti",
  "yano-sky",
]);

/** srcset for a hero photo through Next's image resizer: phones get ~828-1200px, large screens 1920px. */
export function heroSrcSet(slug: string, fallback: string) {
  if (!HERO_PHOTOS.has(slug)) return { src: fallback, srcSet: undefined };
  const u = (w: number) =>
    `/_next/image?url=${encodeURIComponent(`/roster/hero/${slug}.jpg`)}&w=${w}&q=85`;
  return {
    src: u(1920),
    srcSet: [828, 1200, 1920].map((w) => `${u(w)} ${w}w`).join(", "),
  };
}
