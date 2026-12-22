"use client";

import Image from "next/image";
import { type CSSProperties, useCallback, useId, useState } from "react";
import type { NameRecord } from "@/data/names/catalog";
import {
  defaultNameDisplayStyle,
  resolveNameArtwork,
  type NameDisplayStyleId,
} from "./display-styles";
import styles from "./NameArt.module.css";

type NameArtProps = Readonly<{
  name: Pick<NameRecord, "id" | "arabic">;
  displayStyle?: NameDisplayStyleId | null;
  className?: string;
  homeEntrance?: boolean;
}>;

function SvgNameArt({ src, arabic, homeEntrance }: { src: string; arabic: string; homeEntrance?: boolean }) {
  // Load styles on demand. Keep the layers mounted so a rapid change of mind
  // reverses the same opacity transitions, even while the new SVG is loading.
  const [ready, setReady] = useState<string[]>([]);
  const [failed, setFailed] = useState<string[]>([]);
  const selected = ready.includes(src);
  // The first artwork is visible from the server HTML, so it paints as soon as
  // it decodes instead of waiting for hydration and a load callback.
  const active = selected ? src : ready.at(-1) ?? (failed.includes(src) ? undefined : src);
  const sources = selected ? ready : [...ready, src];
  const filterId = useId();
  const markReady = useCallback((source: string) => {
    setReady((current) => current.includes(source) ? current : [...current, source]);
  }, []);
  // A remounted, already decoded SVG can be painted immediately. Waiting for
  // Next Image's load callback would flash the live-text fallback for a frame.
  const checkCachedArt = useCallback((image: HTMLImageElement | null) => {
    if (image?.complete && image.naturalWidth > 0) markReady(src);
  }, [markReady, src]);

  return (
    <span
      className={styles.content}
      data-loaded={!!active}
      data-crossfade={ready.length > 1 || undefined}
      style={{ "--art-mask": `url("${active ?? src}")` } as CSSProperties}
    >
      <span className={styles.text}>{arabic}</span>
      <svg width="0" height="0" className={styles.filter} aria-hidden="true">
        <filter id={filterId} colorInterpolationFilters="sRGB">
          <feFlood floodColor="currentColor" result="ink" />
          <feComposite in="ink" in2="SourceAlpha" operator="in" />
        </filter>
      </svg>
      {sources.map((source) => (
        <Image
          key={source}
          ref={source === src ? checkCachedArt : undefined}
          className={styles.artwork}
          data-active={source === active || undefined}
          src={source}
          alt=""
          aria-hidden="true"
          fill
          unoptimized
          loading="eager"
          fetchPriority={homeEntrance ? "high" : undefined}
          style={{ filter: `url("#${filterId}")` }}
          onLoad={() => markReady(source)}
          onError={() => {
            setReady((current) => current.filter((item) => item !== source));
            setFailed((current) => current.includes(source) ? current : [...current, source]);
          }}
        />
      ))}
    </span>
  );
}

export default function NameArt({
  name,
  displayStyle = defaultNameDisplayStyle,
  className,
  homeEntrance,
}: NameArtProps) {
  const src = displayStyle === null ? undefined : resolveNameArtwork(displayStyle, name.id);

  return (
    <span className={className ? `${styles.root} ${className}` : styles.root} lang="ar" dir="rtl">
      {src ? (
        <SvgNameArt key={name.id} src={src} arabic={name.arabic} homeEntrance={homeEntrance} />
      ) : (
        <span className={styles.text}>{name.arabic}</span>
      )}
    </span>
  );
}
