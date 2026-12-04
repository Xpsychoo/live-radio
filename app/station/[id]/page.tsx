import type { Metadata } from "next";
import { notFound } from "next/navigation";
import RadioApp from "@/components/RadioApp";
import { getStation } from "@/lib/radioBrowser";
import { countryName } from "@/lib/format";
import { SITE_NAME, SITE_URL, jsonLd, listingPath, stationCopy } from "@/lib/seo";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const s = await getStation(id);
  if (!s) return { title: "Station not found", robots: { index: false } };
  const copy = stationCopy(s);
  return {
    title: { absolute: copy.title },
    description: copy.description,
    alternates: { canonical: `/station/${s.id}` },
    openGraph: { title: `${s.name} 📻 Live`, description: copy.description, type: "website", siteName: SITE_NAME, url: `/station/${s.id}` },
    twitter: { card: "summary_large_image", title: `${s.name} 📻 Live`, description: copy.description },
  };
}

// A shared link opens the app with this station loaded in the full-screen player.
export default async function StationPage({ params }: Props) {
  const { id } = await params;
  const station = await getStation(id);
  if (!station) notFound();
  const copy = stationCopy(station);
  const url = `${SITE_URL}/station/${station.id}`;
  const crumbs = [{ name: SITE_NAME, item: SITE_URL }];
  if (station.countryCode) {
    crumbs.push({ name: `${countryName(station.countryCode, station.country)} radio`, item: SITE_URL + listingPath(station.countryCode, "") });
  }
  crumbs.push({ name: station.name, item: url });
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "RadioStation",
        "@id": url,
        name: station.name,
        url,
        ...(station.homepage ? { sameAs: station.homepage } : {}),
        ...(station.favicon ? { logo: station.favicon, image: station.favicon } : {}),
        ...(station.countryCode ? { address: { "@type": "PostalAddress", addressCountry: station.countryCode } } : {}),
        ...(station.tags.length ? { keywords: station.tags.join(", ") } : {}),
        description: copy.description,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, ...c })),
      },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />
      <RadioApp initialStation={station} heading={{ h1: copy.h1, intro: copy.intro }} />
    </>
  );
}
