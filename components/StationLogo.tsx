"use client";

import { useState } from "react";
import type { Station } from "@/lib/types";
import { hueFrom } from "@/lib/format";

/** size "fill" stretches to the parent box; the parent sets font-size for the fallback letter. */
export default function StationLogo({ station, size = 52 }: { station: Station; size?: number | "fill" }) {
  const [failed, setFailed] = useState<string | null>(null);
  const fill = size === "fill";
  const style = fill ? { width: "100%", height: "100%" } : { width: size, height: size };

  if (station.favicon && failed !== station.favicon) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- third-party logos of unknown hosts
      <img
        className="logo"
        style={style}
        src={station.favicon}
        alt=""
        loading="lazy"
        draggable={false}
        referrerPolicy="no-referrer"
        onError={() => setFailed(station.favicon)}
      />
    );
  }

  const hue = hueFrom(station.name);
  return (
    <span
      className="logo logo-fallback"
      style={{
        ...style,
        ...(fill ? {} : { fontSize: size * 0.42 }),
        background: `linear-gradient(135deg, hsl(${hue} 70% 55%), hsl(${(hue + 50) % 360} 70% 40%))`,
      }}
      aria-hidden="true"
    >
      {station.name.replace(/[^\p{L}\p{N}]/gu, "").charAt(0).toUpperCase() || "♪"}
    </span>
  );
}
