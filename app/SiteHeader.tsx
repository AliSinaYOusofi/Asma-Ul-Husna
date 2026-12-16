"use client";

import { BookOpen, Bookmark, LayoutGrid, Maximize, Menu, Moon, SlidersHorizontal, Sun, X } from "lucide-react";
import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { useSelectedLayoutSegments } from "next/navigation";
import { getNameBySlug } from "@/data/names/catalog";
import { SettingsDialog } from "@/features/settings/SettingsDialog";
import { useAutoPlayFocus, useImmersive, usePreferences, usePreferencesHydrated } from "@/stores/StoreProvider";
import { preferenceSelectors } from "@/stores/preferences";
import popup from "@/features/settings/Popup.module.css";
import styles from "./SiteHeader.module.css";

const destinations = [
  { segment: "names", label: "All 99 Names", Icon: LayoutGrid },
  { segment: "study", label: "Study", Icon: BookOpen },
  { segment: "bookmarks", label: "Bookmarks", Icon: Bookmark },
];

const compactHeader = "(max-width: 48rem), (max-height: 31rem) and (max-width: 60rem)";

function subscribeToWidth(update: () => void) {
  const query = window.matchMedia(compactHeader);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}

export function SiteHeader() {
  const compact = useSyncExternalStore(subscribeToWidth, () => window.matchMedia(compactHeader).matches, () => false);
  const menu = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const settingsButton = useRef<HTMLButtonElement>(null);
  const segments = useSelectedLayoutSegments();
  const activeSegment = segments[0];
  const reader = !segments.length || (activeSegment === "names" && segments.length === 2 && !!getNameBySlug(segments[1]));
  const [immersive, setImmersive] = useImmersive();
  useLayoutEffect(() => {
    if (!reader) setImmersive(false);
  }, [reader, setImmersive]);
  const autoPlayFocused = useAutoPlayFocus();
  const hidden = reader && (autoPlayFocused || immersive);
  const animation = usePreferences(preferenceSelectors.animation);
  const updatePreferences = usePreferences((state) => state.updatePreferences);
  const preferencesReady = usePreferencesHydrated();

  function closeMenu() {
    if (menu.current?.matches(":popover-open")) menu.current.hidePopover();
  }

  return (
    <>
      <a href="#main-content" inert={hidden} className={styles.skipLink}>Skip to main content</a>
      <header className={styles.header} inert={hidden} data-animation={animation}>
        <Link href="/" className={styles.brand} prefetch={false} data-home-entrance="brand">
          <span className={styles.seal} aria-hidden="true" />
          Asma ul Husna
        </Link>
        <button
          ref={menuButton}
          type="button"
          aria-label="Main menu"
          popoverTarget="main-navigation"
          className={styles.menuButton}
          data-home-entrance="menu"
        >
          <Menu size={23} aria-hidden="true" />
          <X size={23} aria-hidden="true" />
        </button>
        <nav
          id="main-navigation"
          ref={menu}
          popover={compact ? "auto" : undefined}
          className={compact ? `${styles.nav} ${popup.popup}` : styles.nav}
          data-animation={compact ? animation : undefined}
          aria-label="Main navigation"
        >
          <div className={styles.links} data-home-entrance-row={compact ? undefined : "links"}>
            {destinations.map(({ segment, label, Icon }) => (
              <Link
                key={segment}
                href={`/${segment}`}
                className={styles.item}
                aria-current={activeSegment === segment ? "location" : undefined}
                prefetch={false}
                onNavigate={closeMenu}
              >
                <Icon size={18} strokeWidth={1.6} aria-hidden="true" />
                {label}
              </Link>
            ))}
          </div>
          <div className={styles.utilities} data-home-entrance-row={compact ? undefined : "utilities"}>
            <button
              ref={settingsButton}
              type="button"
              className={`${styles.item} ${styles.settings}`}
              aria-haspopup="dialog"
              popoverTarget="settings-dialog"
              onClick={closeMenu}
            >
              <SlidersHorizontal size={16} aria-hidden="true" />
              Settings
            </button>
            {reader && (
              <button
                type="button"
                className={`${styles.item} ${styles.immersive}`}
                aria-label="Immersive mode"
                title="Immersive mode · Tap the page or press Escape to return"
                onClick={() => {
                  closeMenu();
                  setImmersive(true);
                }}
              >
                <Maximize size={17} aria-hidden="true" />
                <span className={styles.themeLabel}>Immersive mode</span>
              </button>
            )}
            <button
              type="button"
              className={`${styles.item} ${styles.themeToggle}`}
              aria-label={compact ? "Switch theme" : "Toggle light or dark theme"}
              title="Toggle light or dark theme"
              disabled={!preferencesReady}
              onClick={(event) => {
                const dark = getComputedStyle(event.currentTarget).colorScheme === "dark";
                updatePreferences({ colorMode: dark ? "light" : "dark" });
                closeMenu();
              }}
            >
              <Sun className={styles.sun} size={18} aria-hidden="true" />
              <Moon className={styles.moon} size={18} aria-hidden="true" />
              <span className={styles.themeLabel}>Switch theme</span>
            </button>
          </div>
        </nav>
        <SettingsDialog trigger={compact ? menuButton : settingsButton} />
      </header>
    </>
  );
}
