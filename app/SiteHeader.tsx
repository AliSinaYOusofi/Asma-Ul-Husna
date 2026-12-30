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

const repositoryUrl = "https://github.com/AliSinaYOusofi/Asma-Ul-Husna";

const compactHeader = "(max-width: 48rem), (max-height: 31rem) and (max-width: 60rem)";

function subscribeToWidth(update: () => void) {
  const query = window.matchMedia(compactHeader);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}

// Lucide no longer ships brand icons, so this is GitHub's own mark.
function GitHubMark() {
  return (
    <svg viewBox="0 0 16 16" width={18} height={18} fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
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
            <a
              href={repositoryUrl}
              className={`${styles.item} ${styles.source}`}
              aria-label={t("viewOnGitHub")}
              title={t("viewOnGitHub")}
              onClick={closeMenu}
            >
              <GitHubMark />
              <span className={styles.themeLabel}>{t("viewOnGitHub")}</span>
            </a>
          </div>
        </nav>
        <SettingsDialog id={settingsId} trigger={compact ? menuButton : settingsButton} menu={compact ? menu : undefined} />
      </header>
      {saveFailed && <p role="status" className="text-center text-sm"><bdi>{common("progressSaveFailed")}</bdi></p>}
    </>
  );
}
