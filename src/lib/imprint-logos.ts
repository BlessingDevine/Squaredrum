/**
 * Imprints with a logo badge (Robert, Dec 2026: small logos in the bottom-right corner of the imprint covers, on the
 * Imprints page only).
 * The files are 192px copies of LABELS/<Label>/Artwork/Logo.png in public/imprint-logos/<slug>.webp. A new one: resize the label's Logo.png into that folder and add the slug here.
 */
const SLUGS = new Set([
  "barrio-sonico", "cartel32", "elemental", "globe-trotter-ent", "gravedigger-music", "island-fyah-ent",
  "livity-sound-system", "moonroot-afrique", "piano-nation", "redwood-records", "riot-temple", "sembora", "serenity-soundz",
  "sol-de-oro-music", "sunflag-africa", "velvet-noir-records", "waivy-records", "wavelight-records",
]);

export const imprintLogo = (slug: string): string | null => (SLUGS.has(slug) ? `/imprint-logos/${slug}.webp` : null);
