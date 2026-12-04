"use client";

import type { Station } from "@/lib/types";
import { flagEmoji } from "@/lib/format";
import type { PlayerStatus } from "./usePlayer";
import StationLogo from "./StationLogo";
import { HeartIcon } from "./icons";

interface Props {
  station: Station;
  status: PlayerStatus | null; // null when this card is not the current station
  favorite: boolean;
  onPlay: (s: Station) => void;
  onToggleFavorite: (s: Station) => void;
}

export default function StationCard({ station, status, favorite, onPlay, onToggleFavorite }: Props) {
  const active = status !== null;
  const meta = [station.country, ...station.tags.slice(0, 2)].filter(Boolean).join(" · ");

  return (
    <li className={`card${active ? " active" : ""}`}>
      <button className="card-main" onClick={() => onPlay(station)} aria-label={`Play ${station.name}`}>
        <StationLogo station={station} />
        <span className="card-text">
          <span className="card-name">{station.name}</span>
          <span className="card-meta">
            {station.countryCode && <span className="flag">{flagEmoji(station.countryCode)}</span>}
            {meta}
          </span>
        </span>
        {active && (
          <span className={`eq${status === "playing" ? " on" : ""}`} aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        )}
      </button>
      <button
        className={`fav${favorite ? " on" : ""}`}
        onClick={() => onToggleFavorite(station)}
        aria-pressed={favorite}
        aria-label={favorite ? `Remove ${station.name} from favorites` : `Add ${station.name} to favorites`}
      >
        <HeartIcon filled={favorite} />
      </button>
    </li>
  );
}
