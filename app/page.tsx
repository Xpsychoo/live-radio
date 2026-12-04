import type { Metadata } from "next";
import RadioApp from "@/components/RadioApp";
import { ListingJsonLd, firstPage } from "@/lib/listing";
import { SEO_GENRES, SITE_NAME, SITE_URL, jsonLd } from "@/lib/seo";

export const revalidate = 3600;
export const metadata: Metadata = { alternates: { canonical: "/" }, openGraph: { url: "/" } };

// The home page: the most popular stations worldwide, rendered on the server for search engines.
// Returning listeners get their saved country and genre once the app loads.
export default async function Page() {
  const data = await firstPage(null, null);
  const site = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        alternateName: ["CloudRadio", "Cloud Radio"],
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/?q={search_term_string}` },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "WebApplication",
        name: SITE_NAME,
        url: SITE_URL,
        applicationCategory: "MusicApplication",
        operatingSystem: "Any",
        browserRequirements: "Requires a modern web browser",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        description:
          "Listen to thousands of live radio stations from around the world, free. Search by name, country or genre; FM, music, news and talk radio.",
        featureList: [
          "Thousands of live radio stations",
          "Search by country and genre",
          "Favorites and recently played",
          "Sleep timer",
          "Chromecast and AirPlay",
          "Installable app",
        ],
        keywords: SEO_GENRES.map((g) => `${g.name} radio`).join(", "),
        creator: { "@type": "Person", name: "Ajay Choudhary", url: "https://ajaychoudhary.netlify.app/" },
      },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(site) }} />
      <ListingJsonLd country={null} genre={null} data={data} />
      <RadioApp initial={data ?? undefined} />
    </>
  );
}
