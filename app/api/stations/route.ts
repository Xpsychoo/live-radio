import { NextResponse, type NextRequest } from "next/server";
import { searchStations } from "@/lib/directory";

function intParam(value: string | null, fallback: number) {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) ? n : fallback;
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  try {
    const body = await searchStations({
      q: sp.get("q") ?? undefined,
      country: sp.get("country") ?? undefined,
      tag: sp.get("tag") ?? undefined,
      order: sp.get("order") === "clickcount" ? "clickcount" : "votes",
      limit: intParam(sp.get("limit"), 40),
      offset: intParam(sp.get("offset"), 0),
    });
    return NextResponse.json(body, {
      headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600" },
    });
  } catch {
    return NextResponse.json({ error: "Station directory unreachable" }, { status: 502 });
  }
}
