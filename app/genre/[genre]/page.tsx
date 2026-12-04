import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import RadioApp from "@/components/RadioApp";
import { ListingJsonLd, firstPage, genreFromSlug, listingMetadata } from "@/lib/listing";
import { SEO_GENRES } from "@/lib/seo";

type Props = { params: Promise<{ genre: string }> };

export const revalidate = 3600;
export const generateStaticParams = async () => SEO_GENRES.map((g) => ({ genre: g.tag }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const genre = genreFromSlug((await params).genre);
  return genre ? listingMetadata(null, genre) : {};
}

export default async function GenrePage({ params }: Props) {
  const slug = (await params).genre;
  const genre = genreFromSlug(slug);
  if (!genre) notFound();
  if (slug !== genre.tag) permanentRedirect(`/genre/${genre.tag}`);
  const data = await firstPage(null, genre);
  return (
    <>
      <ListingJsonLd country={null} genre={genre} data={data} />
      <RadioApp initial={data ?? undefined} initialFilter={{ country: "", genre: genre.tag }} />
    </>
  );
}
