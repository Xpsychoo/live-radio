import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import RadioApp from "@/components/RadioApp";
import { ListingJsonLd, firstPage, genreFromSlug, listingMetadata, resolveCountry } from "@/lib/listing";
import { countrySlug } from "@/lib/seo";

type Props = { params: Promise<{ country: string; genre: string }> };

export const revalidate = 3600;
export const generateStaticParams = async () => [];

/** Below this many stations a combination is too thin to be worth a search result. */
const MIN_INDEXED = 6;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  const [country, genre] = [await resolveCountry(p.country), genreFromSlug(p.genre)];
  if (!country || !genre) return {};
  const data = await firstPage(country, genre);
  const thin = data !== null && data.stations.length < MIN_INDEXED;
  return { ...listingMetadata(country, genre), ...(thin ? { robots: { index: false, follow: true } } : {}) };
}

export default async function CountryGenrePage({ params }: Props) {
  const p = await params;
  const [country, genre] = [await resolveCountry(p.country), genreFromSlug(p.genre)];
  if (!country || !genre) notFound();
  if (p.country !== countrySlug(country.code) || p.genre !== genre.tag) {
    permanentRedirect(`/radio/${countrySlug(country.code)}/${genre.tag}`);
  }
  const data = await firstPage(country, genre);
  return (
    <>
      <ListingJsonLd country={country} genre={genre} data={data} />
      <RadioApp initial={data ?? undefined} initialFilter={{ country: country.code, genre: genre.tag }} />
    </>
  );
}
