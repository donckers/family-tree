import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { clampScale, finiteNumber, type PanView } from "../lib/viewport";

interface Options {
  minK: number;
  maxK: number;
  initial?: PanView;
  clamp: (view: PanView) => PanView;
  ignoreSelector?: string;
}

export function usePanZoom({ minK, maxK, initial, clamp, ignoreSelector }: Options) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [view, setViewState] = useState<PanView>(initial ?? { x: 0, y: 0, k: 1 });
  const [animate, setAnimate] = useState(true);
  const viewRef = useRef(view);
  viewRef.current = view;
  const clampRef = useRef(clamp);
  clampRef.current = clamp;
  const drag = useRef<{ pointerId: number; x: number; y: number; vx: number; vy: number } | null>(null);

  const setView = (next: PanView | ((prev: PanView) => PanView), withAnimation = false) => {
    setAnimate(withAnimation);
    setViewState((prev) => {
      const raw = typeof next === "function" ? next(prev) : next;
      return clampRef.current({
        x: finiteNumber(raw.x),
        y: finiteNumber(raw.y),
        k: clampScale(raw.k, minK, maxK),
      });
    });
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId === event.pointerId) drag.current = null;
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      /* Capture may already be gone. */
    }
    setViewState((prev) => clampRef.current(prev));
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    if (ignoreSelector && (event.target as Element).closest(ignoreSelector)) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* Capture can fail if the pointer is already released. */
    }
    const current = viewRef.current;
    drag.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      vx: current.x,
      vy: current.y,
    };
    setAnimate(false);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start || start.pointerId !== event.pointerId) return;
    setView({
      k: viewRef.current.k,
      x: start.vx + (event.clientX - start.x),
      y: start.vy + (event.clientY - start.y),
    });
  };

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const current = viewRef.current;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const mx = event.clientX - rect.left;
      const my = event.clientY - rect.top;
      const nextK = clampScale(current.k * (event.deltaY > 0 ? 0.92 : 1.08), minK, maxK);
      const scale = current.k || 1;
      const wx = (mx - current.x) / scale;
      const wy = (my - current.y) / scale;
      setView({ k: nextK, x: mx - wx * nextK, y: my - wy * nextK });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [minK, maxK]);

  return {
    wrapRef,
    view,
    viewRef,
    animate,
    setAnimate,
    setView,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onLostPointerCapture: endDrag,
    },
  };
}
