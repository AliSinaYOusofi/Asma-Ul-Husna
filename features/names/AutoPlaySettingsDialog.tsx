"use client";

import { Timer, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { SettingChoice } from "@/features/settings/SettingsForm";
import { StatusMessage } from "@/features/navigation/StatusMessage";
import popup from "@/features/settings/Popup.module.css";
import styles from "@/features/settings/Settings.module.css";
import { usePreferences, usePreferencesHydrated, useMotionPreference } from "@/stores/StoreProvider";
import { preferenceSelectors } from "@/stores/preferences";
import {
  autoPlayDurationUnits, autoPlayPaceOptions, autoPlayTransitions, getCustomAutoPlayReadingMs, type CustomAutoPlayPace,
} from "./autoPlaySettings";
import actions from "./NameActions.module.css";

function isOutside(dialog: HTMLDialogElement, x: number, y: number) {
  const { left, top, right, bottom } = dialog.getBoundingClientRect();
  return x < left || x >= right || y < top || y >= bottom;
}

export function AutoPlaySettingsDialog() {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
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
        aria-label="Auto Play settings"
        data-label="Pace"
        data-tooltip="Auto Play settings"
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
          <h2 id={`${id}-title`}>Auto Play settings</h2>
          <form method="dialog">
            <button className={styles.close} type="submit" aria-label="Close Auto Play settings">
              <X size={20} aria-hidden="true" />
            </button>
          </form>
        </header>
        <div className={`${styles.dialogContent} ${styles.settings}`}>
          <div>
            <SettingChoice id={`${id}-pace`} label="Time per Name" value={pace} options={autoPlayPaceOptions}
              onChange={(autoPlayPace) => {
                setDraft(null);
                updatePreferences({ autoPlayPace });
              }} />
            <div className={styles.customPace} inert={pace !== "custom"}>
              <div>
                <div className={styles.row}>
                  <label className={styles.label} htmlFor={`${id}-duration`}>Duration</label>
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
                <SettingChoice id={`${id}-unit`} label="Unit" value={unit} options={autoPlayDurationUnits}
                  onChange={(unit) => updateCustomPace(amount, unit)} />
                <StatusMessage id={`${id}-duration-error`} className={styles.saveStatus}
                  message={invalid ? "Enter a valid duration greater than zero. Auto Play will use your last valid duration." : null} />
              </div>
            </div>
          </div>
          <SettingChoice id={`${id}-transition`} label="Transition" value={transition} options={autoPlayTransitions}
            onChange={(autoPlayTransition) => updatePreferences({ autoPlayTransition })} />
          <StatusMessage className={styles.saveStatus}
            message={saveFailed ? "Changes apply for this visit. This browser couldn't save them." : null} />
        </div>
      </dialog>
    </>
  );
}
