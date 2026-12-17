import type { MetadataRoute } from "next";
import { getCountries, searchStations } from "@/lib/directory";
import { MIN_INDEXED_STATIONS, SEO_GENRES, SITE_URL, countrySlug, listingPath } from "@/lib/seo";

// Served at /radio/sitemap.xml: the country + genre pages (/radio/<country>/<genre>).
export const revalidate = 86400;

/** The countries with the most stations; smaller ones rarely have enough per genre. */
const TOP_COUNTRIES = 30;
/** Directory requests in flight at once, to stay polite to the community-run API. */
const CONCURRENCY = 6;

/**
 * True when the page would be indexed. Asks for the same ordering and filters as the page,
 * over a smaller window: if the first 10 rows already give enough stations, the page's 40 do too.
 */
async function hasEnough(country: string, tag: string): Promise<boolean> {
  try {
    const { stations } = await searchStations({ country, tag, order: "votes", limit: 10, cacheFor: 86400 });
    return stations.length >= MIN_INDEXED_STATIONS;
  } catch {
    return false; // Unknown: leave it out rather than list a page that may be noindex.
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let countries: Awaited<ReturnType<typeof getCountries>> = [];
  try {
    countries = (await getCountries()).sort((a, b) => b.count - a.count);
  } catch {
    return [];
  }

  const seenSlugs = new Set<string>();
  const pairs: { country: string; tag: string }[] = [];
  for (const c of countries) {
    const slug = countrySlug(c.code);
    if (seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);
    for (const g of SEO_GENRES) pairs.push({ country: c.code, tag: g.tag });
    if (seenSlugs.size >= TOP_COUNTRIES) break;
  }

  const keep: boolean[] = new Array(pairs.length).fill(false);
  let next = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (next < pairs.length) {
        const i = next++;
        keep[i] = await hasEnough(pairs[i].country, pairs[i].tag);
      }
    }),
  );

  const now = new Date();
  return pairs
    .filter((_, i) => keep[i])
    .map((p) => ({
      url: SITE_URL + listingPath(p.country, p.tag),
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.7,
    }));
}
