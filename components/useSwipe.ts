"use client";

import { useEffect, useRef } from "react";

export type SwipeDir = "left" | "right" | "up" | "down";

interface Options {
  onSwipe: (dir: SwipeDir) => void;
  /** Distance in px that commits a swipe (a quick flick commits sooner). */
  threshold?: number;
  /** Which directions to track. Default: both axes. */
  axis?: "x" | "both";
  /** Element that receives the drag CSS variables. Default: the swipe element itself. */
  target?: () => HTMLElement | null;
}

/**
 * Swipe and drag gestures from one set of Pointer Events, so touch, mouse and pen all work.
 * While dragging it sets CSS variables on the target for live feedback:
 *   --dx / --dy    offset in px along the locked axis
 *   --dxn / --dyn  the same offsets as plain numbers (usable in calc() with deg)
 *   --pl / --pr / --pd  0…1 progress towards a right, left or down commit
 * and the classes "swiping" and "swiping-x" or "swiping-y".
 * Drags that start on a button, input or link inside the element are ignored, and the
 * click that browsers fire after a drag is swallowed.
 */
export function useSwipe<T extends HTMLElement>(options: Options) {
  const ref = useRef<T>(null);
  const opts = useRef(options);

  useEffect(() => {
    opts.current = options;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let start: { x: number; y: number; t: number; id: number } | null = null;
    let axis: "x" | "y" | null = null;

    const target = () => opts.current.target?.() ?? el;
    const setVars = (dx: number, dy: number) => {
      const t = target();
      const th = opts.current.threshold ?? 80;
      t.style.setProperty("--dx", `${dx}px`);
      t.style.setProperty("--dy", `${dy}px`);
      t.style.setProperty("--dxn", String(dx));
      t.style.setProperty("--dyn", String(dy));
      t.style.setProperty("--pl", String(Math.min(1, Math.max(0, -dx) / th)));
      t.style.setProperty("--pr", String(Math.min(1, Math.max(0, dx) / th)));
      t.style.setProperty("--pd", String(Math.min(1, Math.max(0, dy) / th)));
    };
    const clear = () => {
      target().classList.remove("swiping", "swiping-x", "swiping-y");
      setVars(0, 0);
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const hit = (e.target as Element).closest("button, input, select, textarea, a, [data-no-swipe]");
      if (hit && hit !== el && el.contains(hit)) return;
      start = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
      axis = null;
    };

    const onMove = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      let dx = e.clientX - start.x;
      let dy = e.clientY - start.y;
      if (!axis) {
        if (Math.hypot(dx, dy) < 8) return; // still a tap
        axis = Math.abs(dx) >= Math.abs(dy) || opts.current.axis === "x" ? "x" : "y";
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          // Pointer already released.
        }
        target().classList.add("swiping", `swiping-${axis}`);
      }
      if (axis === "x") dy = 0;
      else dx = 0;
      e.preventDefault();
      setVars(dx, dy);
    };

    const onUp = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      const s = start;
      start = null;
      if (!axis) return; // a tap: let the click through
      const d = axis === "x" ? e.clientX - s.x : e.clientY - s.y;
      const speed = Math.abs(d) / Math.max(1, performance.now() - s.t); // px per ms
      const th = opts.current.threshold ?? 80;
      const commit = Math.abs(d) > th || (speed > 0.5 && Math.abs(d) > 30);
      clear();
      // Swallow the click the browser fires after a drag.
      const kill = (ev: Event) => {
        ev.stopPropagation();
        ev.preventDefault();
      };
      el.addEventListener("click", kill, { capture: true, once: true });
      setTimeout(() => el.removeEventListener("click", kill, { capture: true }), 0);
      if (commit) opts.current.onSwipe(axis === "x" ? (d < 0 ? "left" : "right") : d < 0 ? "up" : "down");
    };

    const onCancel = (e: PointerEvent) => {
      if (start && e.pointerId === start.id) {
        start = null;
        clear();
      }
    };

    // Stop the browser starting a native image or text drag with the mouse.
    const onDragStart = (e: DragEvent) => e.preventDefault();

    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onCancel);
    el.addEventListener("dragstart", onDragStart);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onCancel);
      el.removeEventListener("dragstart", onDragStart);
    };
  }, []);

  return ref;
}
