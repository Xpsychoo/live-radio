import { NextResponse, type NextRequest } from "next/server";
import { rbFetch, toStation, type RawStation } from "@/lib/radioBrowser";
import type { Station, StationsResponse } from "@/lib/types";

function intParam(value: string | null, fallback: number, min: number, max: number) {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const params = new URLSearchParams({
    limit: String(intParam(sp.get("limit"), 40, 1, 100)),
    offset: String(intParam(sp.get("offset"), 0, 0, 10000)),
    order: sp.get("order") === "clickcount" ? "clickcount" : "votes",
    reverse: "true",
    hidebroken: "true",
    is_https: "true",
  });

  const q = sp.get("q")?.trim().slice(0, 100);
  if (q) params.set("name", q);
  const country = sp.get("country")?.trim().toUpperCase();
  if (country && /^[A-Z]{2}$/.test(country)) params.set("countrycode", country);
  const tag = sp.get("tag")?.trim().toLowerCase().slice(0, 50);
  if (tag) params.set("tag", tag);

  try {
    const raw = await rbFetch<RawStation[]>(`/json/stations/search?${params}`, 600);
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
    const body: StationsResponse = { stations, rawCount: raw.length };
    return NextResponse.json(body, {
      headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600" },
    });
  } catch {
    return NextResponse.json({ error: "Station directory unreachable" }, { status: 502 });
  }
}
