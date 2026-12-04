/** "IN" -> 🇮🇳 */
export function flagEmoji(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) return "🌐";
  return String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

/** Stable hue from a string, for placeholder logos. */
export function hueFrom(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) % 360;
  return h;
}

export function streamInfo(codec: string, bitrate: number): string {
  return [codec, bitrate ? `${bitrate} kbps` : ""].filter(Boolean).join(" · ");
}

// Radio Browser uses formal names ("The Russian Federation"); show the common ones.
const displayNames =
  typeof Intl !== "undefined" && "DisplayNames" in Intl ? new Intl.DisplayNames(["en"], { type: "region" }) : null;

/** "IN" -> "India", "RU" -> "Russia". */
export function countryName(code: string, fallback = code): string {
  try {
    return displayNames?.of(code) ?? fallback;
  } catch {
    return fallback;
  }
}
