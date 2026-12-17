import { countryName } from "./format";
import type { Station } from "./types";

/** Public address of the site. Set NEXT_PUBLIC_SITE_URL if it moves to a custom domain. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://cloudradio.vercel.app").replace(/\/$/, "");
export const SITE_NAME = "Live Radio";
/** Stations per page, in the app and on server-rendered listings. */
export const LIST_PAGE_SIZE = 40;
/** A country + genre page with fewer stations than this is too thin to be a search result: noindex, and kept out of the sitemap. */
export const MIN_INDEXED_STATIONS = 6;

/**
 * Genres with their own landing page (/genre/<tag>). Tags are Radio Browser tags; names are
 * how people search for them. Kept to genres with plenty of stations, so no page is thin.
 */
export const SEO_GENRES: { tag: string; name: string }[] = [
  { tag: "pop", name: "Pop" },
  { tag: "news", name: "News" },
  { tag: "rock", name: "Rock" },
  { tag: "jazz", name: "Jazz" },
  { tag: "classical", name: "Classical" },
  { tag: "bollywood", name: "Bollywood" },
  { tag: "talk", name: "Talk" },
  { tag: "electronic", name: "Electronic" },
  { tag: "hiphop", name: "Hip-Hop" },
  { tag: "lofi", name: "Lo-fi" },
  { tag: "devotional", name: "Devotional" },
  { tag: "sports", name: "Sports" },
  { tag: "chillout", name: "Chillout" },
  { tag: "oldies", name: "Oldies" },
  { tag: "country", name: "Country Music" },
  { tag: "dance", name: "Dance" },
  { tag: "80s", name: "80s" },
  { tag: "90s", name: "90s" },
  { tag: "ambient", name: "Ambient" },
  { tag: "reggae", name: "Reggae" },
  { tag: "latin", name: "Latin" },
  { tag: "kpop", name: "K-pop" },
  { tag: "christian", name: "Christian" },
  { tag: "blues", name: "Blues" },
  { tag: "metal", name: "Metal" },
  { tag: "soul", name: "Soul" },
  { tag: "punjabi", name: "Punjabi" },
  { tag: "tamil", name: "Tamil" },
  { tag: "arabic", name: "Arabic" },
  { tag: "lounge", name: "Lounge" },
];

const GENRE_BY_TAG = new Map(SEO_GENRES.map((g) => [g.tag, g]));

export function genreName(tag: string): string {
  return GENRE_BY_TAG.get(tag)?.name ?? tag.charAt(0).toUpperCase() + tag.slice(1);
}

export function genreFromSlug(slug: string): { tag: string; name: string } | null {
  return GENRE_BY_TAG.get(decodeURIComponent(slug).toLowerCase()) ?? null;
}

/** "Côte d’Ivoire" -> "cote-divoire" */
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’'&]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function countrySlug(code: string): string {
  return slugify(countryName(code)) || code.toLowerCase();
}

/** URL of the listing for a country and/or genre. */
export function listingPath(country: string, genre: string): string {
  if (country && genre) return `/radio/${countrySlug(country)}/${encodeURIComponent(genre)}`;
  if (country) return `/radio/${countrySlug(country)}`;
  if (genre) return `/genre/${encodeURIComponent(genre)}`;
  return "/";
}

/** Titles, headings and intros: what people search for, written plainly. */
export function listingCopy(country: { code: string } | null, genre: { tag: string; name: string } | null) {
  const place = country ? countryName(country.code) : "";
  if (country && genre) {
    return {
      title: `${genre.name} Radio ${place} – Listen Live Online Free`,
      h1: `${genre.name} radio from ${place}`,
      description: `Listen to live ${genre.name.toLowerCase()} radio stations from ${place} online, free. Stream ${place} ${genre.name.toLowerCase()} FM radio on your phone or computer, no sign-up needed.`,
      intro: `Live ${genre.name.toLowerCase()} stations broadcasting from ${place}. Tap any station to start listening.`,
    };
  }
  if (country) {
    return {
      title: `${place} Radio Live – Listen to ${place} FM Radio Stations Online Free`,
      h1: `Live radio from ${place}`,
      description: `Listen to live radio from ${place} online, free: FM stations, music, news and talk radio from across ${place}. Works on your phone and computer, no sign-up needed.`,
      intro: `FM, music, news and talk stations broadcasting live from ${place}. Tap any station to start listening.`,
    };
  }
  if (genre) {
    return {
      title: `${genre.name} Radio – Listen to Live ${genre.name} Radio Stations Online Free`,
      h1: `${genre.name} radio`,
      description: `Listen to live ${genre.name.toLowerCase()} radio stations from around the world online, free. Stream ${genre.name.toLowerCase()} music and shows on your phone or computer, no sign-up needed.`,
      intro: `Live ${genre.name.toLowerCase()} stations from around the world. Tap any station to start listening.`,
    };
  }
  return {
    title: "Live Radio – Listen to Free Online Radio Stations & FM Music Worldwide",
    h1: "Listen to live radio from around the world",
    description:
      "Listen to thousands of live radio stations online, free: FM radio, music, news, Bollywood, jazz, lo-fi and more from over 200 countries. No sign-up, works on phone and computer.",
    intro: "Thousands of live FM and internet radio stations, free. Pick a country or genre, or tap Surprise me.",
  };
}

export function stationCopy(s: Station) {
  const place = s.countryCode ? countryName(s.countryCode, s.country) : s.country;
  const what = s.tags.length ? ` – ${s.tags.slice(0, 3).join(", ")}` : "";
  return {
    title: `${s.name} Live – Listen Online Free${place ? ` (${place})` : ""}`,
    h1: `${s.name} live`,
    description: `Listen to ${s.name} live online, free${place ? `: radio from ${place}` : ""}${what}. Stream it on your phone or computer with no sign-up.`,
    intro: `${s.name} is streaming live${place ? ` from ${place}` : ""}. Press play to listen.`,
  };
}

/** A <script type="application/ld+json"> body that can't break out of the script tag. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
