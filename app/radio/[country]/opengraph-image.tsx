import { firstPage, listingImage, ogSize, resolveCountry } from "@/lib/listing";

export const alt = "Live radio stations";
export const size = ogSize;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ country: string }> }) {
  const country = await resolveCountry((await params).country);
  const data = country ? await firstPage(country, null) : null;
  return listingImage(country, null, data?.stations.map((s) => s.name));
}
