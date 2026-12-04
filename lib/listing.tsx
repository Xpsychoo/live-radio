import type { Metadata } from "next";
import { ImageResponse } from "next/og";
import { getCountries, searchStations } from "./directory";
import { countryName, flagEmoji } from "./format";
import { LIST_PAGE_SIZE as PAGE_SIZE, SITE_NAME, SITE_URL, countrySlug, genreFromSlug, jsonLd, listingCopy, listingPath } from "./seo";
import type { Country, StationsResponse } from "./types";


export type Genre = { tag: string; name: string };

/** "/radio/india" -> India. Also accepts a country code ("in"), which the page redirects to the slug. */
export async function resolveCountry(slug: string): Promise<Country | null> {
  const s = decodeURIComponent(slug).toLowerCase();
  let countries: Country[];
  try {
    countries = await getCountries();
  } catch {
    // Directory down: still serve the page for a valid code or known name.
    const code = s.length === 2 ? s.toUpperCase() : null;
    return code && countryName(code) !== code ? { code, name: countryName(code), count: 0 } : null;
  }
  return countries.find((c) => countrySlug(c.code) === s) ?? countries.find((c) => c.code.toLowerCase() === s) ?? null;
}

export { genreFromSlug };

/** The first page of stations, as the app would fetch it; null if the directory is unreachable. */
export async function firstPage(country?: Country | null, genre?: Genre | null): Promise<StationsResponse | null> {
  try {
    return await searchStations({ country: country?.code, tag: genre?.tag, order: "votes", limit: PAGE_SIZE });
  } catch {
    return null;
  }
}

export function listingMetadata(country: Country | null, genre: Genre | null): Metadata {
  const copy = listingCopy(country, genre);
  const path = listingPath(country?.code ?? "", genre?.tag ?? "");
  return {
    title: { absolute: copy.title },
    description: copy.description,
    alternates: { canonical: path },
    openGraph: { title: copy.title, description: copy.description, url: path, type: "website", siteName: SITE_NAME },
    twitter: { card: "summary_large_image", title: copy.title, description: copy.description },
  };
}

/** Structured data for a listing: breadcrumbs and the stations on it. */
export function ListingJsonLd({
  country,
  genre,
  data,
}: {
  country: Country | null;
  genre: Genre | null;
  data: StationsResponse | null;
}) {
  const crumbs = [{ name: SITE_NAME, path: "/" }];
  if (genre && !country) crumbs.push({ name: `${genre.name} radio`, path: listingPath("", genre.tag) });
  if (country) crumbs.push({ name: `${countryName(country.code)} radio`, path: listingPath(country.code, "") });
  if (country && genre) crumbs.push({ name: `${genre.name} radio`, path: listingPath(country.code, genre.tag) });
  const copy = listingCopy(country, genre);
  const graph: object[] = [
    {
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: SITE_URL + c.path })),
    },
  ];
  if (data?.stations.length) {
    graph.push({
      "@type": "ItemList",
      name: copy.h1,
      itemListElement: data.stations.slice(0, 20).map((s, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `${SITE_URL}/station/${s.id}`,
        name: s.name,
      })),
    });
  }
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonLd({ "@context": "https://schema.org", "@graph": graph }) }}
    />
  );
}

export const ogSize = { width: 1200, height: 630 };

/** Share card for the home, country and genre pages. */
export function listingImage(country: Country | null, genre: Genre | null, stations: string[] = []) {
  const place = country ? countryName(country.code) : "";
  const title = country && genre ? `${genre.name} radio · ${place}` : country ? `${place} radio` : genre ? `${genre.name} radio` : "Live Radio";
  const sub = country || genre ? "Listen live, free" : "Thousands of stations from around the world, free";
  const badge = country ? flagEmoji(country.code) : "📻";
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 90px",
          color: "#fff",
          background: "radial-gradient(circle at 85% 15%, #7b2ff7 0%, transparent 45%), radial-gradient(circle at 10% 90%, #ff5f6d 0%, transparent 45%), #0e0c15",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "8px 20px",
              borderRadius: 999,
              background: "#ff3b4e",
              fontSize: 28,
              fontWeight: 700,
              letterSpacing: 2,
            }}
          >
            <div style={{ width: 14, height: 14, borderRadius: 7, background: "#fff" }} />
            LIVE
          </div>
          <div style={{ fontSize: 30, opacity: 0.75 }}>{SITE_URL.replace(/^https?:\/\//, "")}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 28, marginTop: 34 }}>
          <div style={{ fontSize: 96 }}>{badge}</div>
          <div style={{ fontSize: title.length > 22 ? 76 : 96, fontWeight: 800, lineHeight: 1.05 }}>{title}</div>
        </div>
        <div style={{ fontSize: 36, opacity: 0.8, marginTop: 22 }}>{sub}</div>
        {stations.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 44 }}>
            {stations.slice(0, 4).map((n) => (
              <div
                key={n}
                style={{
                  display: "flex",
                  padding: "10px 22px",
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.12)",
                  fontSize: 26,
                }}
              >
                {n.length > 26 ? `${n.slice(0, 25)}…` : n}
              </div>
            ))}
          </div>
        )}
      </div>
    ),
    { ...ogSize, emoji: "twemoji" },
  );
}
