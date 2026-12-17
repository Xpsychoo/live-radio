import { rbFetch, toStation, type RawStation } from "./radioBrowser";
import type { Country, Station, StationsResponse } from "./types";

export interface SearchOptions {
  q?: string;
  country?: string;
  tag?: string;
  order?: "votes" | "clickcount";
  limit?: number;
  offset?: number;
  /** Seconds to cache the directory's answer (default 10 min). */
  cacheFor?: number;
}

/** Search the station directory, keeping only stations a browser can play. */
export async function searchStations(o: SearchOptions): Promise<StationsResponse> {
  const params = new URLSearchParams({
    limit: String(Math.min(100, Math.max(1, o.limit ?? 40))),
    offset: String(Math.min(10000, Math.max(0, o.offset ?? 0))),
    order: o.order === "clickcount" ? "clickcount" : "votes",
    reverse: "true",
    hidebroken: "true",
    is_https: "true",
  });
  const q = o.q?.trim().slice(0, 100);
  if (q) params.set("name", q);
  const country = o.country?.trim().toUpperCase();
  if (country && /^[A-Z]{2}$/.test(country)) params.set("countrycode", country);
  const tag = o.tag?.trim().toLowerCase().slice(0, 50);
  if (tag) params.set("tag", tag);

  const raw = await rbFetch<RawStation[]>(`/json/stations/search?${params}`, o.cacheFor ?? 600);
  // The directory has many duplicate entries of the same station; keep the first.
  const seen = new Set<string>();
  const stations: Station[] = [];
  for (const r of raw) {
    const s = toStation(r);
    if (!s) continue;
    const key = `${s.name.toLowerCase()}|${s.countryCode}`;
    if (seen.has(key)) continue;
    seen.add(key);
    stations.push(s);
  }
  return { stations, rawCount: raw.length };
}

interface RawCountry {
  name: string;
  iso_3166_1: string;
  stationcount: number;
}

/** Countries with stations, sorted by name (cached 1 day). */
export async function getCountries(): Promise<Country[]> {
  const raw = await rbFetch<RawCountry[]>("/json/countries?hidebroken=true", 86400);
  const byCode = new Map<string, Country>();
  for (const c of raw) {
    const code = (c.iso_3166_1 || "").toUpperCase();
    if (!/^[A-Z]{2}$/.test(code) || !c.stationcount) continue;
    const prev = byCode.get(code);
    if (!prev || c.stationcount > prev.count) byCode.set(code, { code, name: c.name, count: c.stationcount });
  }
  return [...byCode.values()].sort((a, b) => a.name.localeCompare(b.name));
}
