import { getCatalog } from "@/lib/catalog";
import { searchCatalog } from "@/lib/site-search";

/**
 * /api/search?q=…: the universal search (artists, albums, songs, genres) for the /search page.
 * Matching and ranking live in lib/search.ts, shared word for word with the GoSquare app.
 */
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").slice(0, 100);
  const results = searchCatalog(await getCatalog(), q);
  return Response.json(results, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
}
