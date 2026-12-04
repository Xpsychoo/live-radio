"use client";

import { useEffect, useRef, useState } from "react";
import type { Station } from "@/lib/types";
import { flagEmoji, hueFrom, streamInfo } from "@/lib/format";
import type { PlayerStatus } from "./usePlayer";
import { useLocalStorage } from "./useLocalStorage";
import RetroRadio from "./RetroRadio";
import Turntable from "./Turntable";
import StationLogo from "./StationLogo";
import { CastIcon, ChevronDownIcon, HeartIcon, ListIcon, MoonIcon, NextIcon, PauseIcon, PlayIcon, PrevIcon, ShareIcon, VolumeIcon } from "./icons";
import { useSwipe } from "./useSwipe";
import { Credit } from "./SiteFooter";
import SimilarStations from "./SimilarStations";
import { formatCountdown } from "./useSleepTimer";

const SLEEP_OPTIONS = [15, 30, 45, 60, 90];

/**
 * True when the element sits inside something that scrolls sideways (the "More like this" row,
 * the station list). A sideways swipe there should scroll it, not change station.
 */
function insideSideScroller(target: Element, root: Element): boolean {
  for (let el: Element | null = target; el && el !== root; el = el.parentElement) {
    if (el.classList.contains("np-list")) return true;
    const overflowX = getComputedStyle(el).overflowX;
    if ((overflowX === "auto" || overflowX === "scroll") && el.scrollWidth > el.clientWidth) return true;
  }
  return false;
}
import { shareStation } from "@/lib/share";

type Skin = "radio" | "vinyl";

interface Props {
  station: Station;
  status: PlayerStatus;
  volume: number;
  queue: Station[];
  queueLabel: string;
  favIds: Set<string>;
  onClose: () => void;
  onToggle: () => void;
  onRetry: () => void;
  onNext: () => void;
  onPrev: () => void;
  onVolume: (v: number) => void;
  onToggleFavorite: (s: Station) => void;
  onPlay: (s: Station) => void;
  /** Play a station with a new queue (from "More like this"). */
  onPlayFrom: (s: Station, list: Station[], label: string) => void;
  skipIn: number | null;
  onCancelSkip: () => void;
  sleep: { remaining: number | null; start: (minutes: number) => void; cancel: () => void };
  castAvailable: boolean;
  casting: boolean;
  onCast: () => void;
}

const STATUS_TEXT: Record<PlayerStatus, string> = {
  idle: "Tap play to listen",
  loading: "Connecting…",
  playing: "Live",
  paused: "Paused",
  error: "Couldn't play this station",
};

export default function NowPlaying(p: Props) {
  const { station, status } = p;
  const [skin, setSkin] = useLocalStorage<Skin>("radio:skin", "radio");
  const [showList, setShowList] = useLocalStorage("radio:np-list", false);
  const listRef = useRef<HTMLOListElement>(null);
  const onCloseRef = useRef(p.onClose);
  const rootRef = useRef<HTMLDivElement>(null);
  // Direction the next station's artwork slides in from.
  const [slide, setSlide] = useState<"from-right" | "from-left" | "none">("none");
  const [toast, setToast] = useState<string | null>(null);
  const [tip, setTip] = useState<string | null>(null);
  const [sleepMenu, setSleepMenu] = useState(false);
  const sleepRef = useRef<HTMLDivElement>(null);
  const active = status === "playing" || status === "loading";
  const favorite = p.favIds.has(station.id);
  const meta = [station.country, ...station.tags.slice(0, 3)].filter(Boolean).join(" · ");
  const info = streamInfo(station.codec, station.bitrate);

  const go = (dir: "next" | "prev") => {
    setSlide(dir === "next" ? "from-right" : "from-left");
    if (dir === "next") p.onNext();
    else p.onPrev();
  };
  const goRef = useRef(go);

  useEffect(() => {
    onCloseRef.current = p.onClose;
    goRef.current = go;
  });

  const closeAnimated = () => {
    rootRef.current?.classList.add("closing");
    setTimeout(() => history.back(), 200);
  };

  // Swipe/drag the artwork: ← → change station, ↓ closes, ↑ shows the list.
  const swipeRef = useSwipe<HTMLDivElement>({
    target: () => rootRef.current,
    onSwipe: (dir) => {
      if (dir === "left") go("next");
      else if (dir === "right") go("prev");
      else if (dir === "down") closeAnimated();
      else setShowList(true);
    },
  });

  // Two-finger sideways swipe on a laptop trackpad.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    let acc = 0;
    let lockUntil = 0;
    let reset: ReturnType<typeof setTimeout> | undefined;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || insideSideScroller(e.target as Element, el)) return;
      e.preventDefault();
      if (performance.now() < lockUntil) return;
      acc += e.deltaX;
      clearTimeout(reset);
      reset = setTimeout(() => (acc = 0), 250);
      if (Math.abs(acc) > 140) {
        goRef.current(acc > 0 ? "next" : "prev");
        acc = 0;
        lockUntil = performance.now() + 800; // one station per gesture
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      clearTimeout(reset);
    };
  }, []);

  // Teach the gestures the first few times the player opens.
  useEffect(() => {
    const seen = Number(localStorage.getItem("radio:swipe-tip") || 0);
    if (seen >= 3) return;
    localStorage.setItem("radio:swipe-tip", String(seen + 1));
    setTip(
      matchMedia("(pointer: coarse)").matches
        ? "Swipe ← → to change station · ↑ list · ↓ close"
        : "Drag the player or press ← → to change station · Esc to close",
    );
    const t = setTimeout(() => setTip(null), 5500);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!sleepMenu) return;
    const onDown = (e: PointerEvent) => {
      if (!sleepRef.current?.contains(e.target as Node)) setSleepMenu(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [sleepMenu]);

  const share = async () => {
    const r = await shareStation(station);
    if (r === "copied") setToast("Link copied: send it to a friend 🎧");
    else if (r === "failed") setToast("Couldn't share this station");
  };

  // The phone's back button closes the player instead of leaving the app.
  useEffect(() => {
    if (!history.state?.nowPlaying) history.pushState({ nowPlaying: true }, "");
    const onPop = () => onCloseRef.current();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") history.back();
      // Arrow keys switch station, except where they already do something (volume slider, fields).
      if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && !(e.target as Element).closest("input, select, textarea")) {
        e.preventDefault();
        goRef.current(e.key === "ArrowRight" ? "next" : "prev");
      }
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, []);

  // Keep the playing station visible in the list.
  useEffect(() => {
    if (!showList) return;
    listRef.current?.querySelector(".np-row.current")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [showList, station.id]);

  return (
    <div
      ref={rootRef}
      className="np"
      role="dialog"
      aria-modal="true"
      aria-label={`Now playing: ${station.name}`}
      style={{ "--hue": hueFrom(station.name) } as React.CSSProperties}
    >
      <div className="np-bg" />

      <header className="np-top">
        <button className="icon-btn" onClick={() => history.back()} aria-label="Close player">
          <ChevronDownIcon />
        </button>
        <div className="np-src">
          <small>Playing from</small>
          <strong>{p.queueLabel}</strong>
        </div>
        <button
          className={`icon-btn${showList ? " on" : ""}`}
          onClick={() => setShowList((v) => !v)}
          aria-pressed={showList}
          aria-label="Station list"
        >
          <ListIcon />
        </button>
      </header>

      <div className={`np-body${showList ? " with-list" : ""}`}>
        <section className="np-main">
          <div className="np-swipe" ref={swipeRef}>
            <span className="np-hint prev" aria-hidden="true">
              ‹ Previous
            </span>
            <span className="np-hint next" aria-hidden="true">
              Next ›
            </span>
            <div className="np-visual">
              <div className="np-visual-move">
                <div key={`${station.id}:${skin}`} className={`np-slide ${slide}`}>
                  {skin === "radio" ? (
                    <RetroRadio station={station} status={status} volume={p.volume} />
                  ) : (
                    <Turntable station={station} status={status} />
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="np-skin" role="radiogroup" aria-label="Player style">
            {(
              [
                ["radio", "📻 Radio"],
                ["vinyl", "💿 Vinyl"],
              ] as const
            ).map(([id, label]) => (
              <button key={id} role="radio" aria-checked={skin === id} className={skin === id ? "on" : ""} onClick={() => setSkin(id)}>
                {label}
              </button>
            ))}
          </div>

          <div className="np-title-row">
            <div className="np-titles">
              <h2 className="np-name">{station.name}</h2>
              <p className="np-meta">
                {station.countryCode && <span className="flag">{flagEmoji(station.countryCode)}</span>}
                {meta}
              </p>
            </div>
            <button className="icon-btn big" onClick={share} aria-label={`Share ${station.name}`}>
              <ShareIcon />
            </button>
            <button
              className={`icon-btn fav big${favorite ? " on" : ""}`}
              onClick={() => p.onToggleFavorite(station)}
              aria-pressed={favorite}
              aria-label="Favorite"
            >
              <HeartIcon size={26} filled={favorite} />
            </button>
          </div>

          <div className={`np-live s-${status}`}>
            <div className="np-track">
              <div className="np-track-fill" />
            </div>
            <div className="np-live-row" aria-live="polite">
              <span>
                {status === "playing" && <span className="live-dot" />}
                {status === "error" && p.skipIn !== null ? (
                  <>
                    Station offline · trying the next one in {p.skipIn}…
                    <button className="link" onClick={p.onCancelSkip}>
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    {STATUS_TEXT[status]}
                    {status === "error" && (
                      <button className="link" onClick={p.onRetry}>
                        Retry
                      </button>
                    )}
                  </>
                )}
              </span>
              <span>{info}</span>
            </div>
          </div>

          <div className="np-controls">
            <button className="icon-btn lg" onClick={() => go("prev")} aria-label="Previous station">
              <PrevIcon size={32} />
            </button>
            <button className={`play-btn xl${status === "loading" ? " busy" : ""}`} onClick={p.onToggle} aria-label={active ? "Pause" : "Play"}>
              {active ? <PauseIcon size={34} /> : <PlayIcon size={34} />}
            </button>
            <button className="icon-btn lg" onClick={() => go("next")} aria-label="Next station">
              <NextIcon size={32} />
            </button>
          </div>

          <label className="np-volume">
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

          <div className="np-extras">
            <div className="sleep" ref={sleepRef}>
              <button
                className={`chip-btn${p.sleep.remaining !== null ? " on" : ""}`}
                onClick={() => setSleepMenu((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={sleepMenu}
              >
                <MoonIcon />
                {p.sleep.remaining !== null ? formatCountdown(p.sleep.remaining) : "Sleep timer"}
              </button>
              {sleepMenu && (
                <div className="sleep-menu" role="menu" aria-label="Stop playing after">
                  <div className="sleep-menu-title">Stop playing after</div>
                  {SLEEP_OPTIONS.map((m) => (
                    <button
                      key={m}
                      role="menuitem"
                      onClick={() => {
                        p.sleep.start(m);
                        setSleepMenu(false);
                        setToast(`🌙 Radio will fade out in ${m < 60 ? `${m} minutes` : m === 60 ? "1 hour" : `${m / 60} hours`}`);
                      }}
                    >
                      {m < 60 ? `${m} minutes` : m === 60 ? "1 hour" : `${m / 60} hours`}
                    </button>
                  ))}
                  {p.sleep.remaining !== null && (
                    <button
                      role="menuitem"
                      className="danger"
                      onClick={() => {
                        p.sleep.cancel();
                        setSleepMenu(false);
                      }}
                    >
                      Turn off timer
                    </button>
                  )}
                </div>
              )}
            </div>
            {(p.castAvailable || p.casting) && (
              <button className={`chip-btn${p.casting ? " on" : ""}`} onClick={p.onCast}>
                <CastIcon />
                {p.casting ? "Casting" : "Cast"}
              </button>
            )}
          </div>

          <SimilarStations
            station={station}
            onPlay={(s, list) => {
              setSlide("from-right");
              p.onPlayFrom(s, list, `Like ${station.name}`);
            }}
          />
        </section>

        {showList && (
          <aside className="np-list" aria-label="Stations">
            <div className="np-list-head">
              <div>
                <small>Up next from</small>
                <strong>{p.queueLabel}</strong>
              </div>
              <button className="icon-btn" onClick={() => setShowList(false)} aria-label="Hide station list">
                <ChevronDownIcon size={22} />
              </button>
            </div>
            <ol ref={listRef}>
              {p.queue.map((s, i) => {
                const current = s.id === station.id;
                return (
                  <li key={s.id} className={`np-row${current ? " current" : ""}`}>
                    <button className="np-row-main" onClick={() => p.onPlay(s)}>
                      <span className="np-row-num">
                        {current ? (
                          <span className={`eq${status === "playing" ? " on" : ""}`}>
                            <i />
                            <i />
                            <i />
                          </span>
                        ) : (
                          i + 1
                        )}
                      </span>
                      <StationLogo station={s} size={40} />
                      <span className="np-row-text">
                        <span className="np-row-name">{s.name}</span>
                        <span className="np-row-meta">
                          {s.countryCode && `${flagEmoji(s.countryCode)} `}
                          {[s.country, s.tags[0]].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                    </button>
                    <button
                      className={`fav${p.favIds.has(s.id) ? " on" : ""}`}
                      onClick={() => p.onToggleFavorite(s)}
                      aria-pressed={p.favIds.has(s.id)}
                      aria-label={`Favorite ${s.name}`}
                    >
                      <HeartIcon size={20} filled={p.favIds.has(s.id)} />
                    </button>
                  </li>
                );
              })}
              <li className="np-list-end">
                <Credit className="np-list-credit" />
              </li>
            </ol>
          </aside>
        )}
      </div>

      {tip && (
        <div className="np-tip" role="status" onClick={() => setTip(null)}>
          {tip}
        </div>
      )}
      {toast && (
        <div className="np-toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
