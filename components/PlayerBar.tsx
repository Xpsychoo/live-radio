"use client";

import type { Station } from "@/lib/types";
import { flagEmoji, streamInfo } from "@/lib/format";
import type { PlayerStatus } from "./usePlayer";
import StationLogo from "./StationLogo";
import { useSwipe } from "./useSwipe";
import { ExpandIcon, HeartIcon, NextIcon, PauseIcon, PlayIcon, PrevIcon, VolumeIcon } from "./icons";

interface Props {
  station: Station;
  status: PlayerStatus;
  volume: number;
  favorite: boolean;
  onToggle: () => void;
  onRetry: () => void;
  onNext: () => void;
  onPrev: () => void;
  onVolume: (v: number) => void;
  onToggleFavorite: () => void;
  onExpand: () => void;
  /** Seconds until auto-skip moves to the next station, or null. */
  skipIn: number | null;
  onCancelSkip: () => void;
  /** Sleep timer milliseconds left, or null. */
  sleepLeft: number | null;
}

const STATUS_TEXT: Record<PlayerStatus, string> = {
  idle: "Tap play to listen",
  loading: "Connecting…",
  playing: "Live",
  paused: "Paused",
  error: "Couldn't play this station",
};

export default function PlayerBar(p: Props) {
  const { station, status } = p;
  const busy = status === "loading";
  const active = status === "playing" || busy;
  // Swipe the station info: ← → change station, ↑ opens the full-screen player.
  const swipeRef = useSwipe<HTMLButtonElement>({
    threshold: 60,
    onSwipe: (dir) => {
      if (dir === "left") p.onNext();
      else if (dir === "right") p.onPrev();
      else if (dir === "up") p.onExpand();
    },
  });

  return (
    <div className="player" role="region" aria-label="Now playing">
      <button ref={swipeRef} className="player-info" onClick={p.onExpand} aria-label={`Open full-screen player for ${station.name}`}>
        <StationLogo station={station} size={48} />
        <div className="player-text">
          <div className="player-name">{station.name}</div>
          <div className={`player-status s-${status}`} aria-live="polite">
            {status === "playing" && <span className="live-dot" />}
            {status === "error" && p.skipIn !== null ? `Station offline · next in ${p.skipIn}` : STATUS_TEXT[status]}
            {p.sleepLeft !== null && status !== "error" && (
              <span className="sleep-badge" title="Sleep timer">
                {" "}
                · 🌙 {Math.ceil(p.sleepLeft / 60000)}m
              </span>
            )}
            {status !== "error" && (
              <span className="player-sub">
                {station.countryCode && ` · ${flagEmoji(station.countryCode)}`}
                {streamInfo(station.codec, station.bitrate) && ` · ${streamInfo(station.codec, station.bitrate)}`}
              </span>
            )}
          </div>
        </div>
        <span className="player-expand" aria-hidden="true">
          <ExpandIcon />
        </span>
      </button>

      <div className="player-controls">
        {status === "error" &&
          (p.skipIn !== null ? (
            <button className="retry-btn subtle" onClick={p.onCancelSkip}>
              Cancel
            </button>
          ) : (
            <button className="retry-btn" onClick={p.onRetry}>
              Retry
            </button>
          ))}
        <button className={`icon-btn fav${p.favorite ? " on" : ""}`} onClick={p.onToggleFavorite} aria-pressed={p.favorite} aria-label="Favorite">
          <HeartIcon filled={p.favorite} />
        </button>
        <button className="icon-btn" onClick={p.onPrev} aria-label="Previous station">
          <PrevIcon />
        </button>
        <button className={`play-btn${busy ? " busy" : ""}`} onClick={p.onToggle} aria-label={active ? "Pause" : "Play"}>
          {active ? <PauseIcon size={26} /> : <PlayIcon size={26} />}
        </button>
        <button className="icon-btn" onClick={p.onNext} aria-label="Next station">
          <NextIcon />
        </button>
        <label className="volume">
          <VolumeIcon />
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={p.volume}
            onChange={(e) => p.onVolume(Number(e.target.value))}
            aria-label="Volume"
          />
        </label>
      </div>
    </div>
  );
}
