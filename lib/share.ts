import type { Station } from "./types";

export function stationUrl(id: string): string {
  return `${location.origin}/station/${id}`;
}

export type ShareResult = "shared" | "copied" | "cancelled" | "failed";

/** Phones get the native share sheet (WhatsApp, Telegram…); desktops copy the link. */
export async function shareStation(s: Station): Promise<ShareResult> {
  const url = stationUrl(s.id);
  const touch = matchMedia("(pointer: coarse)").matches;
  if (touch && typeof navigator.share === "function") {
    try {
      await navigator.share({ title: `${s.name} · Live Radio`, text: `Listen to ${s.name} live 📻`, url });
      return "shared";
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return "cancelled";
      // Share sheet unavailable: fall through to copying.
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    // Clipboard API blocked (e.g. no HTTPS): the old way.
    const ta = document.createElement("textarea");
    ta.value = url;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok ? "copied" : "failed";
  }
}
