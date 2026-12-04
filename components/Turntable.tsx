"use client";

import type { Station } from "@/lib/types";
import type { PlayerStatus } from "./usePlayer";
import StationLogo from "./StationLogo";

/** A record player: the record spins and the tonearm drops while the station plays. */
export default function Turntable({ station, status }: { station: Station; status: PlayerStatus }) {
  return (
    <div className={`deck s-${status}`} aria-hidden="true">
      <div className="platter">
        <div className="record">
          <div className="record-label">
            <StationLogo station={station} size="fill" />
          </div>
          <div className="spindle" />
        </div>
        {/* Light reflection stays still while the record turns under it. */}
        <div className="record-shine" />
      </div>
      <div className="tonearm">
        <div className="arm-pivot" />
        <div className="arm-rod" />
        <div className="arm-head" />
      </div>
      <div className="deck-led" />
      <div className="deck-speed">33⅓</div>
    </div>
  );
}
