import { startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { measureSwipe, settleDuration } from "./nameSwipe";

type Touch = {
  id: number;
  x: number;
  y: number;
  width: number;
  origin: number;
  offset: number;
  time: number;
  velocity: number;
  locked: boolean;
  motion: boolean;
  interrupted: "previous" | "next" | null;
};

type SwipeOptions = {
  enabled: boolean;
  motion: boolean;
  hasPrevious: boolean;
  hasNext: boolean;
  ignore: string;
  onStep: (direction: "previous" | "next") => void;
};

export function useNameSwipe({ enabled, motion, hasPrevious, hasNext, ignore, onStep }: SwipeOptions) {
  const track = useRef<HTMLDivElement>(null);
  const touch = useRef<Touch | null>(null);
  const settling = useRef<{ slide: Animation; direction: "previous" | "next" | null } | null>(null);
  const [previews, setPreviews] = useState(false);

  // Prepare the two SVGs off the input path on touch devices. The pointer
  // handler still mounts them synchronously if a swipe beats the idle slot.
  useEffect(() => {
    if (!enabled || !motion || previews || !navigator.maxTouchPoints) return;
    const prepare = () => startTransition(() => setPreviews(true));
    if (window.requestIdleCallback) {
      const idle = window.requestIdleCallback(prepare);
      return () => window.cancelIdleCallback(idle);
    }
    const timer = window.setTimeout(prepare, 600);
    return () => window.clearTimeout(timer);
  }, [enabled, motion, previews]);

  const reset = useCallback(() => {
    touch.current = null;
    settling.current?.slide.cancel();
    settling.current = null;
    if (track.current) {
      track.current.style.removeProperty("translate");
      delete track.current.dataset.swiping;
    }
  }, []);

  const settle = useCallback((drag: Touch, direction: "previous" | "next" | null) => {
    touch.current = null;
    const node = track.current;
    const target = direction === "next" ? -drag.width : direction === "previous" ? drag.width : 0;
    if (!node || !drag.motion || (!drag.offset && !direction)) {
      reset();
      if (direction) onStep(direction);
      return;
    }

    // Keep the preview in place through the route handoff, even on a slow load.
    const from = `${drag.offset}px`;
    const to = direction ? `${Math.sign(target) * 100}%` : "0px";
    node.dataset.swiping = "";
    node.style.translate = to;
    const slide = node.animate([{ translate: from }, { translate: to }], {
      duration: settleDuration(target - drag.offset, drag.width, drag.velocity),
      easing: "cubic-bezier(.2,.72,.25,1)",
    });
    settling.current = { slide, direction };
    slide.onfinish = () => {
      if (settling.current?.slide !== slide) return;
      if (direction) onStep(direction);
      else reset();
    };
  }, [onStep, reset]);

  const cancel = useCallback(() => {
    if (touch.current) settle(touch.current, null);
  }, [settle]);

  useLayoutEffect(() => reset, [enabled, reset]);

  useLayoutEffect(() => {
    // Keep the gesture active, but stop moving the artwork under the finger.
    if (motion || !touch.current || !track.current) return;
    touch.current.motion = false;
    track.current.style.removeProperty("translate");
    delete track.current.dataset.swiping;
  }, [motion]);

  useEffect(() => {
    function cancelMultitouch(event: globalThis.PointerEvent) {
      if (event.pointerType === "touch" && !event.isPrimary) cancel();
    }
    window.addEventListener("pointerdown", cancelMultitouch, { passive: true });
    window.addEventListener("blur", cancel);
    window.addEventListener("resize", cancel);
    return () => {
      window.removeEventListener("pointerdown", cancelMultitouch);
      window.removeEventListener("blur", cancel);
      window.removeEventListener("resize", cancel);
    };
  }, [cancel]);

  function start(event: PointerEvent<HTMLDivElement>) {
    const node = track.current;
    if (!node || !enabled || !event.isPrimary || event.pointerType !== "touch" ||
      (event.target instanceof Element && event.target.closest(ignore))) return;
    // Once the router owns a finished slide, keep its preview in place.
    const pending = settling.current;
    if (pending?.direction && pending.slide.playState === "finished") return;
    // The animation interpolates px and %, so computed translate may be calc().
    const bounds = node.getBoundingClientRect();
    const origin = pending && node.parentElement
      ? bounds.left - node.parentElement.getBoundingClientRect().left : 0;
    reset();
    const animate = motion;
    if (animate) {
      if (!previews) setPreviews(true);
      if (origin) node.dataset.swiping = "";
      node.style.translate = `${origin}px`;
    }
    touch.current = {
      id: event.pointerId, x: event.clientX, y: event.clientY, width: bounds.width,
      origin, offset: origin, time: event.timeStamp, velocity: 0, locked: false, motion: animate,
      interrupted: pending?.direction ?? null,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const drag = touch.current;
    if (!drag || drag.id !== event.pointerId) return;
    const { vertical, offset } = measureSwipe(event.clientX - drag.x, event.clientY - drag.y, hasPrevious, hasNext, drag.locked, drag.origin);
    if (vertical) return cancel();
    if (!drag.locked && !offset) return;
    const x = Math.max(-drag.width, Math.min(drag.width, offset));
    const elapsed = event.timeStamp - drag.time;
    if (elapsed > 0) drag.velocity = (x - drag.offset) / elapsed;
    drag.time = event.timeStamp;
    drag.offset = x;
    if (drag.motion && track.current) {
      if (!drag.locked) track.current.dataset.swiping = "";
      track.current.style.translate = `${x}px`;
    }
    drag.locked = true;
  }

  function end(event: PointerEvent<HTMLDivElement>) {
    const drag = touch.current;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const { destination } = measureSwipe(dx, event.clientY - drag.y, hasPrevious, hasNext, drag.locked, drag.origin);
    if (event.timeStamp - drag.time > 80) drag.velocity = 0;
    settle(drag, !drag.locked && Math.abs(dx) < 6 ? drag.interrupted : destination);
  }

  function interrupt(event: PointerEvent<HTMLDivElement>) {
    if (touch.current?.id === event.pointerId) cancel();
  }

  return {
    track, previews, reset,
    handlers: { onPointerDown: start, onPointerMove: move, onPointerUp: end, onPointerCancel: interrupt, onLostPointerCapture: interrupt },
  };
}
