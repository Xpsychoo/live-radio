import { ImageResponse } from "next/og";
import { getStation } from "@/lib/radioBrowser";
import { hueFrom } from "@/lib/format";

export const alt = "Live radio station";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Fetch the station logo as a data URL, only if it is a PNG/JPEG the renderer can draw. */
async function logoDataUrl(url: string): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
    const type = res.headers.get("content-type")?.split(";")[0] ?? "";
    if (!res.ok || !/^image\/(png|jpe?g)$/.test(type)) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 1_500_000) return null;
    return `data:${type};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

// The preview card shown when a station link is shared (WhatsApp, X, Slack…).
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await getStation(id);
  const name = s?.name ?? "Live Radio";
  const hue = hueFrom(name);
  const logo = s ? await logoDataUrl(s.favicon) : null;
  const sub = s ? [s.country, ...s.tags.slice(0, 2)].filter(Boolean).join(" · ") : "Thousands of live stations";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          padding: "0 80px",
          gap: 60,
          color: "#fff",
          background: `linear-gradient(135deg, hsl(${hue} 65% 38%) 0%, #0e0c15 75%)`,
        }}
      >
        <div
          style={{
            width: 300,
            height: 300,
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 40,
            background: logo ? "#fff" : `linear-gradient(135deg, hsl(${hue} 70% 55%), hsl(${(hue + 50) % 360} 70% 40%))`,
            boxShadow: "0 30px 60px rgba(0,0,0,0.45)",
            fontSize: 150,
            fontWeight: 700,
            overflow: "hidden",
          }}
        >
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element -- rendered by next/og, not the browser
            <img src={logo} width={300} height={300} style={{ objectFit: "contain" }} alt="" />
          ) : (
            name.replace(/[^\p{L}\p{N}]/gu, "").charAt(0).toUpperCase() || "♪"
          )}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22, minWidth: 0, flex: 1 }}>
          <div style={{ display: "flex" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "8px 20px",
                borderRadius: 999,
                background: "#ff3b4e",
                fontSize: 28,
                fontWeight: 700,
                letterSpacing: 2,
              }}
            >
              <div style={{ width: 14, height: 14, borderRadius: 7, background: "#fff" }} />
              LIVE
            </div>
          </div>
          <div style={{ fontSize: name.length > 28 ? 58 : 76, fontWeight: 800, lineHeight: 1.05 }}>{name}</div>
          <div style={{ fontSize: 32, opacity: 0.8, textTransform: "capitalize" }}>{sub}</div>
          <div style={{ fontSize: 28, opacity: 0.65, marginTop: 20 }}>Listen free on Live Radio</div>
        </div>
      </div>
    ),
    size,
  );
}
