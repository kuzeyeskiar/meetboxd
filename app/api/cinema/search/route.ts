import type { NextRequest } from "next/server";
import { searchDirectors, searchMovies } from "@/lib/cinema/search";

/**
 * GET /api/cinema/search?q=<query>&type=movie|director
 *
 * Live film / director search with real posters and portraits:
 * TMDB when `TMDB_API_KEY` is set, otherwise IMDb's public suggestion index,
 * always merged with the curated catalog. Upstream calls run here (no CORS,
 * no key in the browser) and are cached for an hour.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const q = params.get("q") ?? "";
  const type = params.get("type") === "director" ? "director" : "movie";

  if (q.length > 120) return Response.json({ error: "Query too long" }, { status: 400 });

  const body = type === "director" ? await searchDirectors(q) : await searchMovies(q);
  return Response.json(body, {
    headers: {
      // Browsers reuse a result for a minute; shared caches for an hour, then refresh in the background.
      "Cache-Control": "public, max-age=60, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
