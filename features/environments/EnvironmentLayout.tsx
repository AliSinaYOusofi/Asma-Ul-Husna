"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useSelectedLayoutSegments } from "next/navigation";
import { usePreferences, usePreferencesHydrated } from "@/stores/StoreProvider";
import { preferenceSelectors } from "@/stores/preferences";
import { environments } from "./registry";
import styles from "./EnvironmentLayout.module.css";

export function EnvironmentLayout({ children }: { children: ReactNode }) {
  const segments = useSelectedLayoutSegments();
  const usesPaperLayout = segments.length === 1 && (
    segments[0] === "names" || segments[0] === "study" || segments[0] === "bookmarks"
  );
  const environment = usePreferences(preferenceSelectors.environment);
  const colorMode = usePreferences(preferenceSelectors.colorMode);
  const animation = usePreferences(preferenceSelectors.animation);
  const hydrated = usePreferencesHydrated();
  const container = useRef<HTMLDivElement>(null);
  const [opening, setOpening] = useState<"home" | "name" | null>(() => {
    if (segments.length === 0) return "home";
    return segments[0] === "names" && segments.length === 2 ? "name" : null;
  });
  const openingHome = opening === "home" && segments.length === 0;

  // Retire the entrance after its first run, including when motion is off.
  // Only observe finite entrance elements, since the sky has infinite animations.
  useEffect(() => {
    if (!opening || !hydrated || !container.current) return;
    const items = container.current.querySelectorAll("[data-environment-entrance], [data-home-entrance], [data-home-entrance-row] > *");
    const animations = Array.from(items).flatMap((item) => item.getAnimations());
    let cancelled = false;
    void Promise.allSettled(animations.map((item) => item.finished)).then(() => {
      if (!cancelled) setOpening(null);
    });
    return () => { cancelled = true; };
  }, [hydrated, opening, openingHome]);

  const { Background, appearances } = environments[environment];
  const colors = {
    "--environment-light-foreground": appearances.light.foreground,
    "--environment-dark-foreground": appearances.dark.foreground,
  } as CSSProperties;

  return (
    <div
      ref={container}
      className={styles.environment}
      data-home={openingHome ? "" : undefined}
      data-opening={opening ?? undefined}
      data-paper-layout={usesPaperLayout}
      data-environment={environment}
      data-color-mode={colorMode}
      data-animation={hydrated ? animation : "reduced"}
      data-preferences-ready={hydrated}
    >
      {!usesPaperLayout && (
        <div className={styles.backdrop}>
          <Background environment={environment} colorMode={colorMode} animation={hydrated ? animation : "reduced"} />
        </div>
      )}
      <div className={styles.content} style={colors}>
        {children}
        {!usesPaperLayout && (
          <small className={styles.credit} inert={environment !== "milky-way"}>
            <span>
              <a href="https://www.eso.org/public/images/eso0932a/">ESO/S. Brunier</a>
              {" · "}<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
              {" · Cropped and tinted"}
            </span>
          </small>
        )}
      </div>
    </div>
  );
}
