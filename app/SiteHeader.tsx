"use client";

import { Moon, Sun } from "lucide-react";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { SettingsDialog } from "@/features/settings/SettingsDialog";
import { useAutoPlayFocus, usePreferences, usePreferencesHydrated } from "@/stores/StoreProvider";
import { preferenceSelectors } from "@/stores/preferences";
import styles from "./SiteHeader.module.css";

const destinations = [
  { segment: "names", label: "All 99 Names" },
  { segment: "study", label: "Study" },
  { segment: "bookmarks", label: "Bookmarks" },
];

export function SiteHeader() {
  const activeSegment = useSelectedLayoutSegment();
  const autoPlayFocused = useAutoPlayFocus();
  const animation = usePreferences(preferenceSelectors.animation);
  const updatePreferences = usePreferences((state) => state.updatePreferences);
  const preferencesReady = usePreferencesHydrated();

  return (
    <>
      <a href="#main-content" inert={autoPlayFocused} className={styles.skipLink}>Skip to main content</a>
      <header className={styles.header} inert={autoPlayFocused} data-animation={animation}>
        <Link href="/" className={styles.brand} prefetch={false} data-home-entrance="brand">
          <span className={styles.seal} aria-hidden="true" />
          Asma ul Husna
        </Link>
        <nav className={styles.nav} aria-label="Main navigation">
          <div className={styles.links} data-home-entrance-row="links">
            {destinations.map(({ segment, label }) => (
              <Link
                key={segment}
                href={`/${segment}`}
                className={styles.item}
                aria-current={activeSegment === segment ? "location" : undefined}
                prefetch={false}
              >
                {label}
              </Link>
            ))}
          </div>
          <div className={styles.utilities} data-home-entrance-row="utilities">
            <SettingsDialog triggerClassName={`${styles.item} ${styles.settings}`} />
            <button
              type="button"
              className={`${styles.item} ${styles.themeToggle}`}
              aria-label="Toggle light or dark theme"
              title="Toggle light or dark theme"
              disabled={!preferencesReady}
              onClick={(event) => {
                const dark = getComputedStyle(event.currentTarget).colorScheme === "dark";
                updatePreferences({ colorMode: dark ? "light" : "dark" });
              }}
            >
              <Sun className={styles.sun} size={18} aria-hidden="true" />
              <Moon className={styles.moon} size={18} aria-hidden="true" />
            </button>
          </div>
        </nav>
      </header>
    </>
  );
}
