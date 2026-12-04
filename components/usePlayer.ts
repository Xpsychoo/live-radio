"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type Hls from "hls.js";
import type { Station } from "@/lib/types";
import { useLocalStorage } from "./useLocalStorage";

export type PlayerStatus = "idle" | "loading" | "playing" | "paused" | "error";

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
    audioRef.current = a;
    a.addEventListener("playing", () => setStatus("playing"));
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
    return () => {
      a.pause();
      hlsRef.current?.destroy();
      hlsRef.current = null;
      a.removeAttribute("src");
      a.load();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  const start = useCallback(
    async (s: Station) => {
      const a = audioRef.current;
      if (!a) return;
      const token = ++tokenRef.current;
      detach();
      a.volume = volume;
      stationRef.current = s;
      setStation(s);
      setStatus("loading");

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
    [detach, volume],
  );

  const toggle = useCallback(() => {
    const a = audioRef.current;
    const s = stationRef.current;
    if (!a || !s) return;
    const st = statusRef.current;
    if (st === "playing" || st === "loading") {
      // Bumping the token cancels a start() still connecting. Set the status here:
      // detach() reloads the element, which drops the queued "pause" event.
      tokenRef.current++;
      a.pause();
      detach();
      setStatus("paused");
      return;
    }
    // Resuming reconnects, which also jumps back to the live broadcast.
    void start(s);
  }, [detach, start]);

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

  return { station, status, volume, setVolume, start, toggle, retry, restore };
}
