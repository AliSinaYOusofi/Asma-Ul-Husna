"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { usePreferences } from "@/stores/StoreProvider";
import { preferenceSelectors } from "@/stores/preferences";
import { SettingsForm } from "./SettingsForm";
import styles from "./Settings.module.css";

export function SettingsDialog({ triggerClassName }: { triggerClassName: string }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const animation = usePreferences(preferenceSelectors.animation);

  function positionPanel() {
    const panel = dialog.current;
    const button = trigger.current;
    if (!panel || !button) return;

    const { bottom, right } = button.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth;
    panel.style.setProperty("--settings-top", `${bottom + 8}px`);
    panel.style.setProperty("--settings-right", `${Math.max(12, viewportWidth - right)}px`);
  }

  useEffect(() => {
    function openFromLink() {
      const panel = dialog.current;
      if (window.location.hash !== "#settings" || !panel || panel.matches(":popover-open")) return;

      trigger.current?.focus({ preventScroll: true });
      panel.showPopover();
    }

    function reposition() {
      if (dialog.current?.matches(":popover-open")) positionPanel();
    }

    openFromLink();
    window.addEventListener("hashchange", openFromLink);
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, { passive: true });
    return () => {
      window.removeEventListener("hashchange", openFromLink);
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition);
    };
  }, []);

  return (
    <>
      <button
        ref={trigger}
        className={triggerClassName}
        type="button"
        aria-haspopup="dialog"
        popoverTarget="settings-dialog"
      >
        <SlidersHorizontal size={16} aria-hidden="true" />
        Settings
      </button>
      <div
        ref={dialog}
        id="settings-dialog"
        role="dialog"
        popover="auto"
        className={styles.dialog}
        data-animation={animation}
        aria-labelledby="settings-title"
        onBeforeToggle={(event) => {
          if (event.newState === "open") positionPanel();
        }}
        onToggle={(event) => {
          if (event.newState === "open") {
            closeButton.current?.focus({ preventScroll: true });
          } else if (window.location.hash === "#settings") {
            window.history.replaceState(null, "", window.location.pathname + window.location.search);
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
    </>
  );
}
