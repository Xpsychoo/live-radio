import type { Station } from "./types";

// Radio Browser (https://www.radio-browser.info) is a free, community-run station
// directory. It runs several mirrors; we discover them and fall back between them.
const FALLBACK_SERVERS = [
  "de1.api.radio-browser.info",
  "de2.api.radio-browser.info",
  "fi1.api.radio-browser.info",
];
const USER_AGENT = "LiveRadioWeb/1.0";

let serverCache: { list: string[]; at: number } | null = null;

async function getServers(): Promise<string[]> {
  if (serverCache && Date.now() - serverCache.at < 60 * 60 * 1000) return serverCache.list;
  try {
    const res = await fetch("https://all.api.radio-browser.info/json/servers", {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(4000),
      next: { revalidate: 3600 },
    });
    const data = (await res.json()) as { name: string }[];
    const names = [...new Set(data.map((d) => d.name))].filter((n) =>
      n.endsWith(".api.radio-browser.info"),
    );
    if (names.length) {
      // Spread load across mirrors, as the directory asks clients to.
      names.sort(() => Math.random() - 0.5);
      serverCache = { list: names, at: Date.now() };
      return names;
    }
  } catch {
    // Discovery failed: use the known mirrors.
  }
  return FALLBACK_SERVERS;
}

/** GET a Radio Browser path, trying up to three mirrors. revalidate 0 = never cache. */
export async function rbFetch<T>(path: string, revalidate: number): Promise<T> {
  const servers = await getServers();
  let lastError: unknown = new Error("No Radio Browser server reachable");
  for (const host of servers.slice(0, 3)) {
    try {
      const res = await fetch(`https://${host}${path}`, {
        headers: { "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(7000),
        ...(revalidate > 0 ? { next: { revalidate } } : { cache: "no-store" as const }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} from ${host}`);
      return (await res.json()) as T;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

export interface RawStation {
  stationuuid: string;
  name: string;
  url: string;
  url_resolved: string;
  homepage: string;
  favicon: string;
  tags: string;
  country: string;
  countrycode: string;
  language: string;
  codec: string;
  bitrate: number;
  hls: number;
  votes: number;
}

const PLAYLIST_FILE = /\.(pls|m3u|asx|xspf)(\?|$)/i;

/**
 * Keep only stations a browser on an HTTPS page can actually play:
 * the stream must be HTTPS (browsers block http audio there) and not a playlist file.
 */
export function toStation(r: RawStation): Station | null {
  const candidates = [r.url_resolved, r.url].filter(Boolean);
  const url = candidates.find((u) => u.startsWith("https://") && !PLAYLIST_FILE.test(u));
  if (!url) return null;
  return {
    id: r.stationuuid,
    name: r.name?.trim() || "Unnamed station",
    url,
    homepage: r.homepage || "",
    favicon: r.favicon?.startsWith("https://") ? r.favicon : "",
    tags: (r.tags || "")
      .split(",")
      .map((t) => t.trim())
      .filter((t) => t && t.length < 25)
      .slice(0, 4),
    country: r.country || "",
    countryCode: (r.countrycode || "").toUpperCase(),
    language: r.language || "",
    codec: r.codec && r.codec !== "UNKNOWN" ? r.codec : "",
    bitrate: r.bitrate || 0,
    hls: r.hls === 1 || /\.m3u8(\?|$)/i.test(url),
    votes: r.votes || 0,
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** One station by id, or null if unknown or not playable in a browser. Cached for an hour. */
export async function getStation(id: string): Promise<Station | null> {
  if (!UUID.test(id)) return null;
  try {
    const raw = await rbFetch<RawStation[]>(`/json/stations/byuuid/${id}`, 3600);
    return raw[0] ? toStation(raw[0]) : null;
  } catch {
    return null;
  }
}
