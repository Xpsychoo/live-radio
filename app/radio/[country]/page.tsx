import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import RadioApp from "@/components/RadioApp";
import { ListingJsonLd, firstPage, listingMetadata, resolveCountry } from "@/lib/listing";
import { countrySlug } from "@/lib/seo";

type Props = { params: Promise<{ country: string }> };

export const revalidate = 3600;
export const generateStaticParams = async () => [];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const country = await resolveCountry((await params).country);
  return country ? listingMetadata(country, null) : {};
}

export default async function CountryPage({ params }: Props) {
  const slug = (await params).country;
  const country = await resolveCountry(slug);
  if (!country) notFound();
  if (slug !== countrySlug(country.code)) permanentRedirect(`/radio/${countrySlug(country.code)}`);
  const data = await firstPage(country, null);
  return (
    <>
      <ListingJsonLd country={country} genre={null} data={data} />
      <RadioApp initial={data ?? undefined} initialFilter={{ country: country.code, genre: "" }} />
    </>
  );
}
