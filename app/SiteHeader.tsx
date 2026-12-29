"use client";

import { BookOpen, Bookmark, LayoutGrid, Maximize, Menu, Moon, SlidersHorizontal, Sun, X } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { PageLink } from "@/features/navigation/PageTransition";
import { changeTheme } from "@/features/appearance/changeTheme";
import { useSelectedLayoutSegments } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { getNameBySlug } from "@/data/names/catalog";
import { SettingsDialog } from "@/features/settings/SettingsDialog";
import { useAutoPlayFocus, useImmersive, usePreferences, usePreferencesHydrated, useMotionPreference, useProgressSaveFailed } from "@/stores/StoreProvider";
import popup from "@/features/settings/Popup.module.css";
import styles from "./SiteHeader.module.css";

const destinations = [
  { segment: "names", Icon: LayoutGrid },
  { segment: "study", Icon: BookOpen },
  { segment: "bookmarks", Icon: Bookmark },
];

const compactHeader = "(max-width: 48rem), (max-height: 31rem) and (max-width: 60rem)";

function subscribeToWidth(update: () => void) {
  const query = window.matchMedia(compactHeader);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}

export function SiteHeader() {
  const locale = useLocale();
  const t = useTranslations("Navigation");
  const common = useTranslations("Common");
  const menuId = useId();
  const settingsId = useId();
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
      if (document.fullscreenElement === document.documentElement) document.exitFullscreen().catch(() => {});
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
    // A locale switch can mirror the links without resizing them.
    // Also track every label in case a font load moves the active link.
    const observer = new ResizeObserver(align);
    observer.observe(row);
    for (const link of row.children) observer.observe(link);
    return () => observer.disconnect();
  }, [activeSegment, compact, locale]);

  function closeMenu() {
    if (menu.current?.matches(":popover-open")) menu.current.hidePopover();
  }

  return (
    <>
      <a href="#main-content" inert={hidden} className={styles.skipLink}>{t("skipToContent")}</a>
      <header className={styles.header} inert={hidden} data-animation={animation}>
        <PageLink href="/" className={styles.brand} aria-current={!segments.length ? "page" : undefined} data-home-entrance="brand">
          <span className={styles.seal} aria-hidden="true" />
          <bdi dir="ltr">Asma ul Husna</bdi>
        </PageLink>
        <button
          ref={menuButton}
          type="button"
          aria-label={t("mainMenu")}
          popoverTarget={menuId}
          className={styles.menuButton}
          data-home-entrance="menu"
        >
          <Menu size={23} aria-hidden="true" />
          <X size={23} aria-hidden="true" />
        </button>
        <nav
          id={menuId}
          ref={menu}
          popover={compact ? "auto" : undefined}
          className={compact ? `${styles.nav} ${popup.popup}` : styles.nav}
          data-animation={compact ? animation : undefined}
          aria-label={t("mainNavigation")}
        >
          <div ref={links} className={styles.links} data-home-entrance-row={compact ? undefined : "links"}>
            {destinations.map(({ segment, Icon }) => (
              <PageLink
                key={segment}
                href={`/${segment}`}
                className={styles.item}
                aria-current={activeSegment === segment ? (segments.length === 1 ? "page" : "location") : undefined}
                onNavigate={closeMenu}
              >
                <Icon size={18} strokeWidth={1.6} aria-hidden="true" />
                <bdi>{t(segment)}</bdi>
              </PageLink>
            ))}
          </div>
          <div className={styles.utilities} data-home-entrance-row={compact ? undefined : "utilities"}>
            <button
              ref={settingsButton}
              type="button"
              className={`${styles.item} ${styles.settings}`}
              aria-haspopup="dialog"
              popoverTarget={settingsId}
            >
              <SlidersHorizontal size={16} aria-hidden="true" />
              <bdi>{t("settings")}</bdi>
            </button>
            {reader && (
              <button
                ref={immersiveButton}
                type="button"
                className={`${styles.item} ${styles.immersive}`}
                aria-label={t("immersiveMode")}
                title={t("immersiveHint")}
                onClick={() => {
                  closeMenu();
                  setImmersive(true);
                  document.documentElement.requestFullscreen?.().catch(() => {});
                }}
              >
                <Maximize size={17} aria-hidden="true" />
                <span className={styles.themeLabel}>{t("immersiveMode")}</span>
              </button>
            )}
            <button
              type="button"
              className={`${styles.item} ${styles.themeToggle}`}
              aria-label={compact ? t("switchTheme") : t("toggleTheme")}
              title={t("toggleTheme")}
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
              <span className={styles.themeLabel}>{t("switchTheme")}</span>
            </button>
          </div>
        </nav>
        <SettingsDialog id={settingsId} trigger={compact ? menuButton : settingsButton} menu={compact ? menu : undefined} />
      </header>
      {saveFailed && <p role="status" className="text-center text-sm"><bdi>{common("progressSaveFailed")}</bdi></p>}
    </>
  );
}
