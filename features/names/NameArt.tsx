"use client";

import Image from "next/image";
import { useId, useState } from "react";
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
  const [loaded, setLoaded] = useState(false);
  const filterId = useId();

  return (
    <span className={styles.content} data-loaded={loaded}>
      <span className={styles.text}>{arabic}</span>
      <svg width="0" height="0" className={styles.filter} aria-hidden="true">
        <filter id={filterId} colorInterpolationFilters="sRGB">
          <feFlood floodColor="currentColor" result="ink" />
          <feComposite in="ink" in2="SourceAlpha" operator="in" />
        </filter>
      </svg>
      <Image
        className={styles.artwork}
        src={src}
        alt=""
        aria-hidden="true"
        fill
        unoptimized
        loading="eager"
        fetchPriority={homeEntrance ? "high" : undefined}
        style={{ filter: `url("#${filterId}")` }}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(false)}
      />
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
    <span className={className ? `${styles.root} ${className}` : styles.root} lang="ar" dir="rtl" data-home-entrance={homeEntrance ? "art" : undefined}>
      {src ? (
        <SvgNameArt key={src} src={src} arabic={name.arabic} homeEntrance={homeEntrance} />
      ) : (
        <span className={styles.text}>{name.arabic}</span>
      )}
    </span>
  );
}
