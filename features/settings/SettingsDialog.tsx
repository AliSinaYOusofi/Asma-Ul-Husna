"use client";

import { X } from "lucide-react";
import { useLayoutEffect, useRef, type RefObject } from "react";
import { usePreferences, usePreferencesHydrated } from "@/stores/StoreProvider";
import { preferenceSelectors } from "@/stores/preferences";
import { SettingsForm } from "./SettingsForm";
import popup from "./Popup.module.css";
import styles from "./Settings.module.css";

function positionPanel(panel: HTMLDivElement, button: HTMLButtonElement | null) {
  if (!button) return;
  const { bottom, right, width } = button.getBoundingClientRect();
  // At a responsive breakpoint the old trigger can be hidden for one render.
  if (!width) return;
  const viewportWidth = document.documentElement.clientWidth;
  panel.style.setProperty("--settings-anchor", `${width / 2}px`);
  panel.style.setProperty("--settings-top", `${Math.max(12, bottom + 8)}px`);
  panel.style.setProperty("--settings-right", `${Math.max(12, viewportWidth - right)}px`);
}

export function SettingsDialog({ trigger }: { trigger: RefObject<HTMLButtonElement | null> }) {
  const dialog = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const animation = usePreferences(preferenceSelectors.animation);
  const ready = usePreferencesHydrated();

  useLayoutEffect(() => {
    if (!ready) return;

    function openFromLink() {
      const panel = dialog.current;
      if (window.location.hash !== "#settings" || !panel || panel.matches(":popover-open")) return;
      if (!trigger.current?.getClientRects().length) return;

      trigger.current?.focus({ preventScroll: true });
      panel.showPopover();
    }

    function reposition() {
      if (dialog.current?.matches(":popover-open")) positionPanel(dialog.current, trigger.current);
    }

    openFromLink();
    reposition();
    window.addEventListener("hashchange", openFromLink);
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, { passive: true });
    return () => {
      window.removeEventListener("hashchange", openFromLink);
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition);
    };
  }, [ready, trigger]);

  return (
    <div
      ref={dialog}
      id="settings-dialog"
      role="dialog"
      popover="auto"
      className={`${styles.dialog} ${popup.popup}`}
      data-animation={animation}
      aria-labelledby="settings-title"
      onBeforeToggle={(event) => {
        if (event.newState === "open") positionPanel(event.currentTarget, trigger.current);
      }}
      onToggle={(event) => {
        if (event.newState === "open") {
          closeButton.current?.focus({ preventScroll: true });
        } else {
          if (document.activeElement === document.body) trigger.current?.focus({ preventScroll: true });
          if (window.location.hash === "#settings") {
            window.history.replaceState(null, "", window.location.pathname + window.location.search);
          }
        }
      }}
    >
      <header className={styles.dialogHeader}>
        <h2 id="settings-title">Settings</h2>
        <button
          ref={closeButton}
          className={styles.close}
          type="button"
          aria-label="Close settings"
          popoverTarget="settings-dialog"
          popoverTargetAction="hide"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <div className={styles.dialogContent}>
        <SettingsForm />
      </div>
    </div>
  );
}
