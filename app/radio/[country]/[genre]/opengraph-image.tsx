import { firstPage, genreFromSlug, listingImage, ogSize, resolveCountry } from "@/lib/listing";

export const alt = "Live radio stations";
export const size = ogSize;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ country: string; genre: string }> }) {
  const p = await params;
  const [country, genre] = [await resolveCountry(p.country), genreFromSlug(p.genre)];
  const data = country || genre ? await firstPage(country, genre) : null;
  return listingImage(country, genre, data?.stations.map((s) => s.name));
}
