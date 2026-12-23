"use client";

import { Timer, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { SettingChoice } from "@/features/settings/SettingsForm";
import { StatusMessage } from "@/features/navigation/StatusMessage";
import popup from "@/features/settings/Popup.module.css";
import styles from "@/features/settings/Settings.module.css";
import { usePreferences, usePreferencesHydrated, useMotionPreference } from "@/stores/StoreProvider";
import { preferenceSelectors } from "@/stores/preferences";
import {
  defaultAutoPlaySettings,
  autoPlayDurationUnits, autoPlayPaceOptions, autoPlayTransitions, getCustomAutoPlayReadingMs, type CustomAutoPlayPace,
} from "./autoPlaySettings";
import actions from "./NameActions.module.css";

function isOutside(dialog: HTMLDialogElement, x: number, y: number) {
  const { left, top, right, bottom } = dialog.getBoundingClientRect();
  return x < left || x >= right || y < top || y >= bottom;
}

export function AutoPlaySettingsDialog() {
  const t = useTranslations("Common");
  const autoPlay = useTranslations("AutoPlaySettings");
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const timing = useRef<HTMLDivElement>(null);
  const pressedOutside = useRef(false);
  const pace = usePreferences(preferenceSelectors.autoPlayPace);
  const customPace = usePreferences(preferenceSelectors.autoPlayCustomPace);
  const transition = usePreferences(preferenceSelectors.autoPlayTransition);
  const animation = useMotionPreference();
  const savePreferences = usePreferences((state) => state.updatePreferences);
  const hydrated = usePreferencesHydrated();
  const [saveFailed, setSaveFailed] = useState(false);
  const [draft, setDraft] = useState<{ amount: string; unit: CustomAutoPlayPace["unit"] } | null>(null);
  const amount = draft?.amount ?? String(customPace.amount);
  const unit = draft?.unit ?? customPace.unit;
  const invalid = getCustomAutoPlayReadingMs({ amount: Number(amount), unit }) === null;

  useEffect(() => {
    const panel = dialog.current;
    if (!panel || !timing.current) return;
    // The timing rows can keep expanding after the dialog reaches its height limit.
    const observer = new ResizeObserver(() => {
      const active = document.activeElement;
      if (panel.open && active && panel.contains(active)) {
        active.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
      }
    });
    observer.observe(panel);
    observer.observe(timing.current);
    return () => observer.disconnect();
  }, []);

  function updatePreferences(changes: Parameters<typeof savePreferences>[0]) {
    const saved = savePreferences(changes);
    if (saved !== undefined) setSaveFailed(!saved);
  }

  function updateCustomPace(amount: string, unit: CustomAutoPlayPace["unit"]) {
    setDraft({ amount, unit });
    const customPace = { amount: Number(amount), unit };
    if (getCustomAutoPlayReadingMs(customPace) !== null) updatePreferences({ autoPlayCustomPace: customPace });
  }

  return (
    <>
      <button
        ref={trigger}
        className={actions.control}
        type="button"
        aria-label={autoPlay("title")}
        data-label={autoPlay("pace")}
        data-tooltip={autoPlay("title")}
        aria-haspopup="dialog"
        aria-controls={id}
        disabled={!hydrated}
        onClick={() => {
          // Reset discarded input on the next open so the closing panel keeps its height.
          setDraft(null);
          dialog.current?.showModal();
        }}
      >
        <Timer size={17} aria-hidden="true" />
      </button>
      <dialog
        ref={dialog}
        id={id}
        className={`${styles.dialog} ${styles.modal} ${popup.popup}`}
        data-animation={animation}
        aria-labelledby={`${id}-title`}
        onPointerDown={(event) => {
          pressedOutside.current = event.isPrimary && event.button === 0 && event.target === event.currentTarget
            && isOutside(event.currentTarget, event.clientX, event.clientY);
        }}
        onPointerCancel={() => { pressedOutside.current = false; }}
        onClick={(event) => {
          const shouldClose = pressedOutside.current && event.target === event.currentTarget
            && isOutside(event.currentTarget, event.clientX, event.clientY);
          pressedOutside.current = false;
          if (shouldClose) event.currentTarget.close();
        }}
        onClose={() => {
          if (dialog.current?.open) return;
          pressedOutside.current = false;
          trigger.current?.focus({ preventScroll: true });
        }}
      >
        <header className={styles.dialogHeader}>
          <h2 id={`${id}-title`}>{autoPlay("title")}</h2>
          <form method="dialog">
            <button className={styles.close} type="submit" aria-label={t("closeAutoPlaySettings")}>
              <X size={20} aria-hidden="true" />
            </button>
          </form>
        </header>
        <div className={`${styles.dialogContent} ${styles.settings}`}>
          <div ref={timing}>
            <SettingChoice id={`${id}-pace`} label={autoPlay("timePerName")} value={pace} options={autoPlayPaceOptions}
              getOptionAttributes={() => ({ dir: "auto" })}
              getOptionLabel={key => key === "custom" ? autoPlay("custom")
                : autoPlay(key === defaultAutoPlaySettings.pace ? "defaultPreset" : "preset",
                  { seconds: autoPlayPaceOptions[key].readingMs / 1000 })}
              onChange={(autoPlayPace) => {
                setDraft(null);
                updatePreferences({ autoPlayPace });
              }} />
            <div className={styles.customPace} inert={pace !== "custom"}>
              <div>
                <div className={styles.row}>
                  <label className={styles.label} htmlFor={`${id}-duration`}>{autoPlay("duration")}</label>
                  <input
                    id={`${id}-duration`}
                    className={styles.durationInput}
                    type="number"
                    inputMode="decimal"
                    step="any"
                    value={amount}
                    aria-invalid={invalid || undefined}
                    aria-describedby={invalid ? `${id}-duration-error` : undefined}
                    onChange={(event) => updateCustomPace(event.currentTarget.value, unit)}
                  />
                </div>
                <SettingChoice id={`${id}-unit`} label={autoPlay("unit")} value={unit} options={autoPlayDurationUnits}
                  getOptionLabel={key => autoPlay(`units.${key}`)}
                  onChange={(unit) => updateCustomPace(amount, unit)} />
                <StatusMessage id={`${id}-duration-error`} className={styles.saveStatus}
                  message={invalid ? autoPlay("invalidDuration") : null} />
              </div>
            </div>
          </div>
          <SettingChoice id={`${id}-transition`} label={autoPlay("transition")} value={transition} options={autoPlayTransitions}
            getOptionLabel={key => autoPlay(`transitions.${key}`)}
            onChange={(autoPlayTransition) => updatePreferences({ autoPlayTransition })} />
          <StatusMessage className={styles.saveStatus}
            message={saveFailed ? t("settingsSaveFailed") : null} />
        </div>
      </dialog>
    </>
  );
}
