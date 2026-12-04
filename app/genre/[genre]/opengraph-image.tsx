import { firstPage, genreFromSlug, listingImage, ogSize } from "@/lib/listing";

export const alt = "Live radio stations";
export const size = ogSize;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ genre: string }> }) {
  const genre = genreFromSlug((await params).genre);
  const data = genre ? await firstPage(null, genre) : null;
  return listingImage(null, genre, data?.stations.map((s) => s.name));
}
