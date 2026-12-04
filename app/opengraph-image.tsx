import { listingImage, ogSize } from "@/lib/listing";

export const alt = "Live Radio: thousands of live stations from around the world, free";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return listingImage(null, null, ["Pop", "News", "Jazz", "Bollywood"]);
}
