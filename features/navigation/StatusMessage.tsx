"use client";

import { useLayoutEffect, useRef, useState } from "react";
import styles from "./StatusMessage.module.css";

export function StatusMessage({ message, className, id }: {
  message: string | null;
  className: string;
  id?: string;
}) {
  const region = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(message);
  if (message && message !== text) setText(message);

  // Clear the announcement immediately, keeping the old line only for its exit.
  // A retry can reverse the transition before the line has collapsed.
  useLayoutEffect(() => {
    if (message || !text || !region.current) return;
    let cancelled = false;
    const exit = region.current.getAnimations().map(animation => animation.finished);
    void Promise.allSettled(exit).then(() => {
      if (!cancelled) setText(null);
    });
    return () => { cancelled = true; };
  }, [message, text]);

  return (
    <div ref={region} id={id} role="status" className={`${styles.status} ${className}`} data-visible={!!message}>
      {text && (
        <div className={styles.clip} aria-hidden={!message}>
          <span key={text}><bdi>{text}</bdi></span>
        </div>
      )}
    </div>
  );
}
