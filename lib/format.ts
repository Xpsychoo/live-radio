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
