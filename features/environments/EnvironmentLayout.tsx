"use client";

import type { CSSProperties, ReactNode } from "react";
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
  const { Background, appearances } = environments[environment];
  const colors = {
    "--environment-light-foreground": appearances.light.foreground,
    "--environment-dark-foreground": appearances.dark.foreground,
  } as CSSProperties;

  return (
    <div
      className={styles.environment}
      data-home={segments.length === 0 ? "" : undefined}
      data-paper-layout={usesPaperLayout}
      data-color-mode={colorMode}
      data-animation={hydrated ? animation : "reduced"}
      data-preferences-ready={hydrated}
      style={colors}
    >
      {!usesPaperLayout && (
        <div className={styles.backdrop}>
          <Background colorMode={colorMode} animation={hydrated ? animation : "reduced"} />
        </div>
      )}
      <div className={styles.content}>{children}</div>
    </div>
  );
}
