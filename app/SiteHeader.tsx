"use client";

import { BookOpen, Bookmark, LayoutGrid, Maximize, Menu, Moon, SlidersHorizontal, Sun, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { PageLink } from "@/features/navigation/PageTransition";
import { changeTheme } from "@/features/appearance/changeTheme";
import { useSelectedLayoutSegments } from "next/navigation";
import { getNameBySlug } from "@/data/names/catalog";
import { SettingsDialog } from "@/features/settings/SettingsDialog";
import { useAutoPlayFocus, useImmersive, usePreferences, usePreferencesHydrated, useMotionPreference, useProgressSaveFailed } from "@/stores/StoreProvider";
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
  const links = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const settingsButton = useRef<HTMLButtonElement>(null);
  const immersiveButton = useRef<HTMLButtonElement>(null);
  const saveFailed = useProgressSaveFailed();
  const segments = useSelectedLayoutSegments();
  const activeSegment = segments[0];
  const reader = !segments.length || (activeSegment === "names" && segments.length === 2 && !!getNameBySlug(segments[1]));
  const [immersive, setImmersive] = useImmersive();
  const wasImmersive = useRef(false);
  useLayoutEffect(() => {
    if (!reader) setImmersive(false);
    else if (wasImmersive.current && !immersive) {
      (compact ? menuButton : immersiveButton).current?.focus({ preventScroll: true });
    }
    wasImmersive.current = immersive;
  }, [reader, immersive, compact, setImmersive]);
  // Immersive mode also fills the screen; leaving fullscreen (Escape) leaves it too.
  useEffect(() => {
    if (!immersive) {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      return;
    }
    const leave = () => { if (!document.fullscreenElement) setImmersive(false); };
    document.addEventListener("fullscreenchange", leave);
    return () => document.removeEventListener("fullscreenchange", leave);
  }, [immersive, setImmersive]);
  const autoPlayFocused = useAutoPlayFocus();
  const hidden = reader && (autoPlayFocused || immersive);
  const animation = useMotionPreference();
  const updatePreferences = usePreferences((state) => state.updatePreferences);
  const preferencesReady = usePreferencesHydrated();

  useLayoutEffect(() => {
    const row = links.current;
    if (!row || compact) return;
    const active = row.querySelector<HTMLElement>("[aria-current]");
    if (!active) return;
    function align() {
      if (!row || !active) return;
      row.style.setProperty("--active-x", `${active.offsetLeft}px`);
      row.style.setProperty("--active-width", `${active.offsetWidth}px`);
    }
    align();
    // The other labels can move the active link when the font loads.
    const observer = new ResizeObserver(align);
    observer.observe(row);
    for (const link of row.children) observer.observe(link);
    return () => observer.disconnect();
  }, [activeSegment, compact]);

  function closeMenu() {
    if (menu.current?.matches(":popover-open")) menu.current.hidePopover();
  }

  return (
    <>
      <a href="#main-content" inert={hidden} className={styles.skipLink}>Skip to main content</a>
      <header className={styles.header} inert={hidden} data-animation={animation}>
        <PageLink href="/" className={styles.brand} aria-current={!segments.length ? "page" : undefined} data-home-entrance="brand">
          <span className={styles.seal} aria-hidden="true" />
          Asma ul Husna
        </PageLink>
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
          <div ref={links} className={styles.links} data-home-entrance-row={compact ? undefined : "links"}>
            {destinations.map(({ segment, label, Icon }) => (
              <PageLink
                key={segment}
                href={`/${segment}`}
                className={styles.item}
                aria-current={activeSegment === segment ? (segments.length === 1 ? "page" : "location") : undefined}
                onNavigate={closeMenu}
              >
                <Icon size={18} strokeWidth={1.6} aria-hidden="true" />
                {label}
              </PageLink>
            ))}
          </div>
          <div className={styles.utilities} data-home-entrance-row={compact ? undefined : "utilities"}>
            <button
              ref={settingsButton}
              type="button"
              className={`${styles.item} ${styles.settings}`}
              aria-haspopup="dialog"
              popoverTarget="settings-dialog"
            >
              <SlidersHorizontal size={16} aria-hidden="true" />
              Settings
            </button>
            {reader && (
              <button
                ref={immersiveButton}
                type="button"
                className={`${styles.item} ${styles.immersive}`}
                aria-label="Immersive mode"
                title="Immersive mode · Use Show controls or press Escape to return"
                onClick={() => {
                  closeMenu();
                  setImmersive(true);
                  document.documentElement.requestFullscreen?.().catch(() => {});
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
                const button = event.currentTarget;
                changeTheme(animation, () => {
                  const dark = getComputedStyle(button).colorScheme === "dark";
                  updatePreferences({ colorMode: dark ? "light" : "dark" });
                  closeMenu();
                });
              }}
            >
              <Sun className={styles.sun} size={18} aria-hidden="true" />
              <Moon className={styles.moon} size={18} aria-hidden="true" />
              <span className={styles.themeLabel}>Switch theme</span>
            </button>
          </div>
        </nav>
        <SettingsDialog trigger={compact ? menuButton : settingsButton} menu={compact ? menu : undefined} />
      </header>
      {saveFailed && <p role="status" className="text-center text-sm">This browser couldn’t save your progress. Changes will last only for this visit.</p>}
    </>
  );
}
