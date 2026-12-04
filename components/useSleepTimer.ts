"use client";

import { useEffect, useRef, useState } from "react";

const FADE_MS = 60_000; // fade out over the last minute

interface Options {
  pause: () => void;
  /** Volume multiplier 0…1. */
  setFade: (f: number) => void;
}

/** Stops playback after a chosen time, fading the volume out over the final minute. */
export function useSleepTimer(options: Options) {
  const [endAt, setEndAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const opts = useRef(options);

  useEffect(() => {
    opts.current = options;
  });

  // Tick once a second while a timer runs. Tabs playing audio aren't throttled, so this
  // keeps time with the screen locked.
  useEffect(() => {
    if (endAt === null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [endAt]);

  useEffect(() => {
    if (endAt === null) {
      opts.current.setFade(1);
      return;
    }
    const left = endAt - now;
    if (left <= 0) {
      opts.current.pause();
      opts.current.setFade(1); // full volume again for the next listen
      setEndAt(null);
      return;
    }
    opts.current.setFade(left < FADE_MS ? left / FADE_MS : 1);
  }, [now, endAt]);

  return {
    /** Milliseconds left, or null when no timer is set. */
    remaining: endAt === null ? null : Math.max(0, endAt - now),
    start: (minutes: number) => {
      const t = Date.now();
      setNow(t);
      setEndAt(t + minutes * 60_000);
    },
    cancel: () => setEndAt(null),
  };
}

/** 754000 → "12:34", 4_500_000 → "1:15:00". */
export function formatCountdown(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = h ? String(m).padStart(2, "0") : String(m);
  return `${h ? `${h}:` : ""}${mm}:${String(s).padStart(2, "0")}`;
}
