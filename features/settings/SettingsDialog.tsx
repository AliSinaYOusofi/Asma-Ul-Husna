"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useLayoutEffect, useRef, type RefObject } from "react";
import { useMotionPreference, usePreferencesHydrated } from "@/stores/StoreProvider";
import { SettingsForm } from "./SettingsForm";
import popup from "./Popup.module.css";
import styles from "./Settings.module.css";

// The destination locale mounts a different header. Hand off the open panel once.
let pendingPanel: { path: string; scrollTop: number; dismissed: boolean } | null = null;
const panelKey = "asma-ul-husna.pendingSettings";

// Switching from the global 404 to a locale layout loads a new document.
function savePendingPanel() {
  if (!pendingPanel) return;
  try {
    sessionStorage.setItem(panelKey, JSON.stringify(pendingPanel));
  } catch { /* The language switch still works when storage is blocked. */ }
}

function restorePendingPanel() {
  if (pendingPanel) return;
  try {
    const raw = sessionStorage.getItem(panelKey);
    if (!raw) return;
    sessionStorage.removeItem(panelKey);
    const saved = JSON.parse(raw);
    if (saved?.path === window.location.pathname && Number.isFinite(saved.scrollTop)
      && typeof saved.dismissed === "boolean") pendingPanel = saved;
  } catch { /* Ignore unavailable or malformed session data. */ }
}

function clearSettingsHash() {
  if (window.location.hash === "#settings") {
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
  }
}

function positionPanel(panel: HTMLDivElement, button: HTMLButtonElement | null) {
  if (!button) return;
  const { bottom, left, right, width } = button.getBoundingClientRect();
  // At a responsive breakpoint the old trigger can be hidden for one render.
  if (!width) return;
  const end = getComputedStyle(button).direction === "rtl" ? left : document.documentElement.clientWidth - right;
  panel.style.setProperty("--trigger-center", `${end + width / 2}px`);
  panel.style.setProperty("--trigger-bottom", `${bottom}px`);
  panel.style.setProperty("--trigger-end", `${end}px`);
}

export function SettingsDialog({ id, trigger, menu }: {
  id: string;
  trigger: RefObject<HTMLButtonElement | null>;
  menu?: RefObject<HTMLElement | null>;
}) {
  const t = useTranslations("Common");
  const navigation = useTranslations("Navigation");
  const dialog = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const restoreAfterResize = useRef(false);
  const animation = useMotionPreference();
  const ready = usePreferencesHydrated();

  useLayoutEffect(() => {
    if (!ready) return;

    function openFromLink() {
      const panel = dialog.current;
      if (!panel || panel.matches(":popover-open")) return;
      if (!trigger.current?.getClientRects().length) return;
      if (pendingPanel?.path !== window.location.pathname) pendingPanel = null;
      if (pendingPanel?.dismissed) {
        pendingPanel = null;
        clearSettingsHash();
        trigger.current.focus({ preventScroll: true });
        return;
      }
      if (!pendingPanel && window.location.hash !== "#settings") return;

      trigger.current?.focus({ preventScroll: true });
      panel.showPopover();
    }

    function reposition() {
      if (dialog.current?.matches(":popover-open")) positionPanel(dialog.current, trigger.current);
    }

    function onResize() {
      reposition();
      // Wrapping rows or rotating a phone can push the focused control below the panel.
      const active = document.activeElement;
      if (active && content.current?.contains(active) && dialog.current?.matches(":popover-open")) {
        active.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
      }
    }

    if (restoreAfterResize.current) {
      restoreAfterResize.current = false;
      const active = document.activeElement;
      if (active === document.body || dialog.current?.contains(active)) {
        trigger.current?.focus({ preventScroll: true });
      }
    }
    restorePendingPanel();
    openFromLink();
    onResize();
    // Font loading and changes to neighboring controls can move the trigger.
    const observer = new ResizeObserver(reposition);
    const button = trigger.current;
    if (button) observer.observe(button);
    if (button?.parentElement) observer.observe(button.parentElement);
    window.addEventListener("hashchange", openFromLink);
    window.addEventListener("pagehide", savePendingPanel);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", reposition, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("hashchange", openFromLink);
      window.removeEventListener("pagehide", savePendingPanel);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", reposition);
    };
  }, [ready, trigger]);

  return (
    <div
      ref={dialog}
      id={id}
      role="dialog"
      popover="auto"
      className={`${styles.dialog} ${popup.popup}`}
      data-animation={animation}
      aria-labelledby={`${id}-title`}
      onBeforeToggle={(event) => {
        if (event.newState !== "open") return;
        const panel = event.currentTarget;
        positionPanel(panel, trigger.current);
        const nav = menu?.current;
        const fromMenu = nav?.matches(":popover-open") ?? false;
        panel.toggleAttribute("data-from-menu", fromMenu && animation === "system");
        if (fromMenu && nav) {
          // Capture the visible bounds before native dismissal removes the menu.
          const rect = nav.getBoundingClientRect();
          panel.style.setProperty("--menu-width", `${rect.width}px`);
          panel.style.setProperty("--menu-height", `${rect.height}px`);
          nav.hidePopover();
        }
      }}
      onToggle={(event) => {
        if (event.newState === "open") {
          if (pendingPanel?.path === window.location.pathname && content.current) {
            content.current.scrollTop = pendingPanel.scrollTop;
            pendingPanel = null;
            document.getElementById(`${id}-language`)?.focus();
          } else {
            if (pendingPanel) pendingPanel.dismissed = false;
            closeButton.current?.focus({ preventScroll: true });
          }
        } else {
          // A hidden route must not clear another locale's hash. During a resize
          // the header can still be visible while its previous trigger is hidden.
          if (!event.currentTarget.parentElement?.getClientRects().length) return;
          const active = document.activeElement;
          if (active === document.body || event.currentTarget.contains(active) || menu?.current?.contains(active)) {
            if (trigger.current?.getClientRects().length) trigger.current.focus({ preventScroll: true });
            else restoreAfterResize.current = true;
          }
          // Replacing history mid-switch cancels the pending Next.js navigation.
          if (pendingPanel) pendingPanel.dismissed = true;
          else clearSettingsHash();
        }
      }}
    >
      <header className={styles.dialogHeader}>
        <h2 id={`${id}-title`}>{navigation("settings")}</h2>
        <button
          ref={closeButton}
          className={styles.close}
          type="button"
          aria-label={t("closeSettings")}
          popoverTarget={id}
          popoverTargetAction="hide"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <div ref={content} className={styles.dialogContent}>
        <SettingsForm id={id} onLanguageSwitch={(path) => {
          pendingPanel = { path, scrollTop: content.current?.scrollTop ?? 0, dismissed: false };
        }} />
      </div>
    </div>
  );
}
