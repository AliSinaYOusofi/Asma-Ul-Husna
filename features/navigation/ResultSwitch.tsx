"use client";

import { AnimatePresence, usePresence } from "motion/react";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import styles from "./ResultSwitch.module.css";

export function ResultSwitch({ empty, fallback, children }: {
  empty: boolean;
  fallback: ReactNode;
  children: ReactNode;
}) {
  const region = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const box = region.current;
    const previous = box?.querySelector<HTMLElement>(":scope > [inert]");
    const current = box?.querySelector<HTMLElement>(":scope > :not([inert])");
    if (!box || !previous || !current || box.closest("details:not([open])") || !box.closest('[data-animation="system"]')
      || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // On a quick reversal, start from the height that's on screen.
    const running = box.getAnimations();
    const from = running.length ? box.offsetHeight : previous.offsetHeight;
    const to = current.offsetHeight;
    running.forEach(animation => animation.cancel());
    if (from !== to) {
      // Let the lower controls fade before the shrinking edge reaches them.
      box.animate({ height: [`${from}px`, `${to}px`], overflow: ["clip", "clip"] }, {
        duration: 300, delay: from > to ? 90 : 0, fill: "backwards", easing: "cubic-bezier(.22,.72,.25,1)",
      });
    }
  }, [empty]);

  return (
    <div ref={region} className={styles.region}>
      <AnimatePresence>
        <ResultLayer key={empty ? "empty" : "results"} empty={empty}>
          {empty ? fallback : children}
        </ResultLayer>
      </AnimatePresence>
    </div>
  );
}

function ResultLayer({ empty, children }: { empty: boolean; children: ReactNode }) {
  const [present, remove] = usePresence();
  const layer = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (present || !layer.current) return;
    let cancelled = false;
    // Retained cards are inert, but a pronunciation may already be playing.
    layer.current.querySelectorAll("audio").forEach(audio => audio.pause());
    const fades = layer.current.closest("details:not([open])") ? []
      : layer.current.getAnimations().map(animation => animation.finished);
    void Promise.allSettled(fades).then(() => {
      if (!cancelled) remove();
    });
    return () => { cancelled = true; };
  }, [present, remove]);

  return (
    <div ref={layer} className={styles.layer} data-empty={empty} inert={!present}>
      {children}
    </div>
  );
}
