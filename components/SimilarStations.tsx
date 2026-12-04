"use client";

import { useEffect, useState } from "react";
import type { Station, StationsResponse } from "@/lib/types";
import { flagEmoji } from "@/lib/format";
import StationLogo from "./StationLogo";

// Tags too broad to mean "similar".
const GENERIC_TAGS = new Set(["music", "radio", "fm", "am", "online", "internet", "live", "web", "stream", "various", "hits", "entertainment"]);
const WANT = 12;

async function search(params: Record<string, string>, signal: AbortSignal): Promise<Station[]> {
  const res = await fetch(`/api/stations?${new URLSearchParams({ ...params, limit: "20", order: "votes" })}`, { signal });
  if (!res.ok) return [];
  return ((await res.json()) as StationsResponse).stations;
}

interface Props {
  station: Station;
  onPlay: (s: Station, list: Station[]) => void;
}

/** "More like this": same genre in the same country first, then the genre worldwide, then the country. */
export default function SimilarStations({ station, onPlay }: Props) {
  const [list, setList] = useState<Station[] | null>(null);

  useEffect(() => {
    const ac = new AbortController();
    setList(null);
    const tag = station.tags.find((t) => !GENERIC_TAGS.has(t.toLowerCase()));
    const cc = station.countryCode;
    const seen = new Set([station.id, station.name.toLowerCase()]);
    const out: Station[] = [];
    const add = (more: Station[]) => {
      for (const s of more) {
        if (seen.has(s.id) || seen.has(s.name.toLowerCase())) continue;
        seen.add(s.id);
        seen.add(s.name.toLowerCase());
        out.push(s);
      }
    };

    (async () => {
      try {
        if (tag && cc) add(await search({ tag, country: cc }, ac.signal));
        if (out.length < WANT && tag) add(await search({ tag }, ac.signal));
        if (out.length < WANT && cc) add(await search({ country: cc }, ac.signal));
        setList(out.slice(0, WANT));
      } catch {
        if (!ac.signal.aborted) setList([]);
      }
    })();
    return () => ac.abort();
  }, [station.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (list && list.length === 0) return null;

  return (
    <section className="similar" aria-label="More like this">
      <h3>More like this</h3>
      <ul className="similar-row">
        {list
          ? list.map((s) => (
              <li key={s.id}>
                <button className="similar-card" onClick={() => onPlay(s, list)}>
                  <span className="similar-logo">
                    <StationLogo station={s} size="fill" />
                  </span>
                  <span className="similar-name">{s.name}</span>
                  <span className="similar-meta">
                    {s.countryCode && `${flagEmoji(s.countryCode)} `}
                    {s.tags[0] ?? s.country}
                  </span>
                </button>
              </li>
            ))
          : Array.from({ length: 5 }, (_, i) => (
              <li key={i} aria-hidden="true">
                <div className="similar-card skeleton-card">
                  <span className="similar-logo" />
                  <span className="similar-name">&nbsp;</span>
                </div>
              </li>
            ))}
      </ul>
    </section>
  );
}
