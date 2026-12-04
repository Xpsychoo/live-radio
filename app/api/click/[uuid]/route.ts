import { rbFetch } from "@/lib/radioBrowser";

// Radio Browser asks apps to report a "click" when a station is played;
// it powers the directory's popularity ranking.
export async function POST(_req: Request, { params }: { params: Promise<{ uuid: string }> }) {
  const { uuid } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(uuid)) return new Response(null, { status: 400 });
  try {
    await rbFetch(`/json/url/${uuid}`, 0);
  } catch {
    // Counting is best effort.
  }
  return new Response(null, { status: 204 });
}
