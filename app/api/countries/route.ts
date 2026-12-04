import { NextResponse } from "next/server";
import { rbFetch } from "@/lib/radioBrowser";
import type { Country } from "@/lib/types";

interface RawCountry {
  name: string;
  iso_3166_1: string;
  stationcount: number;
}

export async function GET() {
  try {
    const raw = await rbFetch<RawCountry[]>("/json/countries?hidebroken=true", 86400);
    const byCode = new Map<string, Country>();
    for (const c of raw) {
      const code = (c.iso_3166_1 || "").toUpperCase();
      if (!/^[A-Z]{2}$/.test(code) || !c.stationcount) continue;
      const prev = byCode.get(code);
      if (!prev || c.stationcount > prev.count) {
        byCode.set(code, { code, name: c.name, count: c.stationcount });
      }
    }
    const countries = [...byCode.values()].sort((a, b) => a.name.localeCompare(b.name));
    return NextResponse.json(
      { countries },
      { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } },
    );
  } catch {
    return NextResponse.json({ error: "Station directory unreachable" }, { status: 502 });
  }
}
