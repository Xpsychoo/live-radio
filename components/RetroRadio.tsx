"use client";

import type { Station } from "@/lib/types";
import { hueFrom } from "@/lib/format";
import type { PlayerStatus } from "./usePlayer";
import StationLogo from "./StationLogo";

const LCD_TEXT: Record<PlayerStatus, string> = {
  idle: "STANDBY",
  loading: "TUNING…",
  playing: "ON AIR",
  paused: "PAUSED",
  error: "NO SIGNAL",
};

/** A vintage wooden radio. The dial position is decoration: each station gets its own spot. */
export default function RetroRadio({ station, status, volume }: { station: Station; status: PlayerStatus; volume: number }) {
  const pos = 6 + (hueFrom(station.id) / 360) * 88;
  const long = station.name.length > 16;

  return (
    <div className={`retro s-${status}`} aria-hidden="true">
      <div className="retro-handle" />
      <div className="retro-body">
        <div className="retro-dial">
          <div className="dial-scale">
            {[88, 92, 96, 100, 104, 108].map((n) => (
              <span key={n}>{n}</span>
            ))}
          </div>
          <div className="dial-ticks" />
          <span className="dial-band">FM</span>
          <div className="dial-needle" style={{ left: `${pos}%` }} />
        </div>

        <div className="retro-mid">
          <div className="retro-speaker">
            <div className="retro-badge">
              <StationLogo station={station} size="fill" />
            </div>
          </div>

          <div className="retro-side">
            <div className="retro-lcd">
              <span className="lcd-status">{LCD_TEXT[status]}</span>
              <div className="lcd-marquee">
                <span className={long ? "scroll" : ""}>
                  {long ? `${station.name}  •  ${station.name}  •  ` : station.name}
                </span>
              </div>
            </div>

            <div className="retro-vu">
              {[0, 1].map((i) => (
                <div key={i} className="vu">
                  <div className="vu-scale" />
                  <div className="vu-needle" />
                  <span className="vu-label">{i ? "R" : "L"}</span>
                </div>
              ))}
            </div>

            <div className="retro-knobs">
              <div className="knob-wrap">
                <div className="knob" style={{ transform: `rotate(${-135 + volume * 270}deg)` }} />
                <span>VOL</span>
              </div>
              <div className="knob-wrap">
                <div className="knob" style={{ transform: `rotate(${pos * 3.2 - 140}deg)` }} />
                <span>TUNE</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
