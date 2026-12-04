import type { MetadataRoute } from "next";
import { getCountries, searchStations } from "@/lib/directory";
import { SEO_GENRES, SITE_URL, countrySlug, listingPath } from "@/lib/seo";
import type { Station } from "@/lib/types";

export const revalidate = 86400;

/** Countries with at least this many stations get a page in the sitemap. */
const MIN_COUNTRY_STATIONS = 10;

async function topStations(country?: string, pages = 1): Promise<Station[]> {
  const out: Station[] = [];
  for (let i = 0; i < pages; i++) {
    try {
      const { stations, rawCount } = await searchStations({ country, order: "clickcount", limit: 100, offset: i * 100 });
      out.push(...stations);
      if (rawCount < 100) break;
    } catch {
      break;
    }
  }
  return out;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: now, changeFrequency: "daily", priority: 1 },
    ...SEO_GENRES.map((g) => ({
      url: SITE_URL + listingPath("", g.tag),
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
  ];

  let countries: Awaited<ReturnType<typeof getCountries>> = [];
  try {
    countries = (await getCountries()).filter((c) => c.count >= MIN_COUNTRY_STATIONS);
  } catch {
    // Directory down: the sitemap still lists the genre pages.
  }
  const seenSlugs = new Set<string>();
  for (const c of countries) {
    const slug = countrySlug(c.code);
    if (seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);
    entries.push({ url: `${SITE_URL}/radio/${slug}`, lastModified: now, changeFrequency: "daily", priority: 0.8 });
  }

  // The most listened-to stations worldwide, and in the countries with the most stations.
  const biggest = [...countries].sort((a, b) => b.count - a.count).slice(0, 25);
  const lists = await Promise.all([topStations(undefined, 5), ...biggest.map((c) => topStations(c.code))]);
  const seen = new Set<string>();
  for (const s of lists.flat()) {
    if (seen.has(s.id)) continue;
    seen.add(s.id);
    entries.push({ url: `${SITE_URL}/station/${s.id}`, lastModified: now, changeFrequency: "weekly", priority: 0.6 });
  }
  return entries;
}
