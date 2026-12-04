import type { Metadata } from "next";
import { notFound } from "next/navigation";
import RadioApp from "@/components/RadioApp";
import { getStation } from "@/lib/radioBrowser";

type Props = { params: Promise<{ id: string }> };

function describe(name: string, country: string, tags: string[]) {
  const where = country ? ` from ${country}` : "";
  const what = tags.length ? ` (${tags.slice(0, 3).join(", ")})` : "";
  return `Listen to ${name}${where} live${what}. Free on Live Radio.`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const s = await getStation(id);
  if (!s) return { title: "Station not found · Live Radio" };
  const description = describe(s.name, s.country, s.tags);
  return {
    title: `${s.name} · Live Radio`,
    description,
    alternates: { canonical: `/station/${s.id}` },
    openGraph: { title: `${s.name} 📻 Live`, description, type: "website", siteName: "Live Radio" },
    twitter: { card: "summary_large_image", title: `${s.name} 📻 Live`, description },
  };
}

// A shared link opens the app with this station loaded in the full-screen player.
export default async function StationPage({ params }: Props) {
  const { id } = await params;
  const station = await getStation(id);
  if (!station) notFound();
  return <RadioApp initialStation={station} />;
}
