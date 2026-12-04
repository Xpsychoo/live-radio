import { NextResponse } from "next/server";
import { getCountries } from "@/lib/directory";

export async function GET() {
  try {
    return NextResponse.json(
      { countries: await getCountries() },
      { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } },
    );
  } catch {
    return NextResponse.json({ error: "Station directory unreachable" }, { status: 502 });
  }
}
