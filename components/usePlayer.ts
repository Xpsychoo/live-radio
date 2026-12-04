"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type Hls from "hls.js";
import type { Station } from "@/lib/types";
import { useLocalStorage } from "./useLocalStorage";

export type PlayerStatus = "idle" | "loading" | "playing" | "paused" | "error";

/** A station that hasn't started within this time counts as unavailable. */
const CONNECT_TIMEOUT_MS = 15_000;

// Safari's AirPlay API, which TypeScript's DOM types don't include.
type AirPlayAudio = HTMLAudioElement & { webkitShowPlaybackTargetPicker?: () => void };

interface Handlers {
  onNext: () => void;
  onPrev: () => void;
}

export function usePlayer(handlers: Handlers) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const tokenRef = useRef(0); // bumps on every start, so stale async work is ignored
  const stationRef = useRef<Station | null>(null);
  const handlersRef = useRef(handlers);
  const [station, setStation] = useState<Station | null>(null);
  const [status, setStatusState] = useState<PlayerStatus>("idle");
  // Mirror of status for event handlers and toggle(), which must not read stale state.
  const statusRef = useRef<PlayerStatus>("idle");
  const setStatus = useCallback((next: PlayerStatus) => {
    statusRef.current = next;
    setStatusState(next);
  }, []);
  const [volume, setVolume] = useLocalStorage("radio:volume", 0.8);
  const volumeRef = useRef(volume);
  // 0…1 multiplier on the volume, used by the sleep timer to fade out.
  const fadeRef = useRef(1);
  // Token of the last start() that actually began playing.
  const playedTokenRef = useRef(-1);
  const [castAvailable, setCastAvailable] = useState(false);
  const [casting, setCasting] = useState(false);

  const applyVolume = useCallback(() => {
    if (audioRef.current) audioRef.current.volume = Math.max(0, Math.min(1, volumeRef.current * fadeRef.current));
  }, []);

  useEffect(() => {
    handlersRef.current = handlers;
  });

  /** Drop the stream entirely, so a paused live station stops using data. */
  const detach = useCallback(() => {
    const a = audioRef.current;
    hlsRef.current?.destroy();
    hlsRef.current = null;
    if (a) {
      a.removeAttribute("src");
      a.load();
    }
  }, []);

  useEffect(() => {
    const a = new Audio();
    a.preload = "none";
    // In the page (hidden) so Chromecast and AirPlay can pick it up.
    a.setAttribute("x-webkit-airplay", "allow");
    a.style.display = "none";
    document.body.appendChild(a);
    audioRef.current = a;
    a.addEventListener("playing", () => {
      playedTokenRef.current = tokenRef.current;
      setStatus("playing");
    });
    a.addEventListener("waiting", () => {
      if (!a.paused) setStatus("loading");
    });
    // Pauses we didn't start: headphones unplugged, a phone call, another app taking audio.
    a.addEventListener("pause", () => {
      if (statusRef.current === "playing" || statusRef.current === "loading") setStatus("paused");
    });
    a.addEventListener("error", () => {
      if (a.getAttribute("src")) setStatus("error");
    });

    // Cast: Chromecast through the Remote Playback API (Chrome on Android), AirPlay on Safari.
    const onAirPlay = (e: Event) =>
      setCastAvailable((e as Event & { availability?: string }).availability === "available");
    a.addEventListener("webkitplaybacktargetavailabilitychanged", onAirPlay);
    let watchId: number | null = null;
    const remote = a.remote;
    if (remote) {
      remote
        .watchAvailability((available) => setCastAvailable(available))
        .then((id) => (watchId = id))
        .catch(() => {
          // Browser can't watch for devices (most desktops): keep the button hidden.
        });
      remote.addEventListener("connect", () => setCasting(true));
      remote.addEventListener("disconnect", () => setCasting(false));
    }

    return () => {
      if (remote && watchId !== null) remote.cancelWatchAvailability(watchId).catch(() => {});
      a.pause();
      hlsRef.current?.destroy();
      hlsRef.current = null;
      a.removeAttribute("src");
      a.load();
      a.remove();
      audioRef.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    volumeRef.current = volume;
    applyVolume();
  }, [volume, applyVolume]);

  /** Fade multiplier 0…1 (sleep timer). */
  const setFade = useCallback(
    (f: number) => {
      fadeRef.current = f;
      applyVolume();
    },
    [applyVolume],
  );

  const start = useCallback(
    async (s: Station) => {
      const a = audioRef.current;
      if (!a) return;
      const token = ++tokenRef.current;
      detach();
      applyVolume();
      stationRef.current = s;
      setStation(s);
      setStatus("loading");

      // Some streams never answer: give up after a while so auto-skip can move on.
      setTimeout(() => {
        if (token === tokenRef.current && playedTokenRef.current !== token && statusRef.current === "loading") {
          tokenRef.current++;
          detach();
          setStatus("error");
        }
      }, CONNECT_TIMEOUT_MS);

      if (s.hls && !a.canPlayType("application/vnd.apple.mpegurl")) {
        const { default: HlsLib } = await import("hls.js");
        if (token !== tokenRef.current) return;
        if (!HlsLib.isSupported()) {
          setStatus("error");
          return;
        }
        const hls = new HlsLib();
        hlsRef.current = hls;
        hls.on(HlsLib.Events.ERROR, (_e, data) => {
          if (data.fatal && token === tokenRef.current) setStatus("error");
        });
        hls.loadSource(s.url);
        hls.attachMedia(a);
      } else {
        a.src = s.url;
      }

      try {
        await a.play();
        if (token === tokenRef.current) setStatus("playing");
      } catch (err) {
        if (token !== tokenRef.current) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        setStatus("error");
      }
    },
    [detach, applyVolume, setStatus],
  );

  /** Stop playing (and downloading). No-op unless playing or connecting. */
  const pause = useCallback(() => {
    const a = audioRef.current;
    const st = statusRef.current;
    if (!a || (st !== "playing" && st !== "loading")) return;
    // Bumping the token cancels a start() still connecting. Set the status here:
    // detach() reloads the element, which drops the queued "pause" event.
    tokenRef.current++;
    a.pause();
    detach();
    setStatus("paused");
  }, [detach, setStatus]);

  const toggle = useCallback(() => {
    const s = stationRef.current;
    if (!s) return;
    const st = statusRef.current;
    if (st === "playing" || st === "loading") {
      pause();
      return;
    }
    // Resuming reconnects, which also jumps back to the live broadcast.
    void start(s);
  }, [pause, start]);

  /** Open the Chromecast / AirPlay device picker. */
  const cast = useCallback(() => {
    const a = audioRef.current as AirPlayAudio | null;
    if (!a) return;
    if (a.webkitShowPlaybackTargetPicker) a.webkitShowPlaybackTargetPicker();
    else a.remote?.prompt().catch(() => {});
  }, []);

  /** Show a station in the player without playing it (the last station, on reopening the app). */
  const restore = useCallback(
    (s: Station) => {
      if (stationRef.current) return;
      stationRef.current = s;
      setStation(s);
      setStatus("idle");
    },
    [setStatus],
  );

  const retry = useCallback(() => {
    if (stationRef.current) void start(stationRef.current);
  }, [start]);

  // Lock-screen / headphone / notification controls.
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    const set = (action: MediaSessionAction, fn: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(action, fn);
      } catch {
        // Action not supported by this browser.
      }
    };
    set("play", () => toggle());
    set("pause", () => toggle());
    set("stop", () => toggle());
    set("nexttrack", () => handlersRef.current.onNext());
    set("previoustrack", () => handlersRef.current.onPrev());
    return () => {
      for (const a of ["play", "pause", "stop", "nexttrack", "previoustrack"] as const) set(a, null);
    };
  }, [toggle]);

  useEffect(() => {
    if (!("mediaSession" in navigator) || !station) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: station.name,
      artist: [station.country, station.tags.slice(0, 2).join(", ")].filter(Boolean).join(" · "),
      album: "Live Radio",
      artwork: station.favicon
        ? [{ src: station.favicon }]
        : [{ src: "/icon-512.png", sizes: "512x512", type: "image/png" }],
    });
  }, [station]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.playbackState =
      status === "playing" || status === "loading" ? "playing" : status === "paused" ? "paused" : "none";
  }, [status]);

  return {
    station,
    status,
    volume,
    setVolume,
    start,
    toggle,
    pause,
    retry,
    restore,
    setFade,
    castAvailable,
    casting,
    cast,
  };
}
