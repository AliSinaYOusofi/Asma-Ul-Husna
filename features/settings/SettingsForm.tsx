"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { AmbientControls } from "@/features/audio/AmbientControls";
import { StatusMessage } from "@/features/navigation/StatusMessage";
import { colorModes } from "@/features/appearance/color-modes";
import { changeTheme } from "@/features/appearance/changeTheme";
import { animationOptions } from "@/features/appearance/motion";
import { environmentOptions } from "@/features/environments/options";
import { nameDisplayStyles } from "@/features/names/display-styles";
import { useMotionPreference, usePreferences, usePreferencesHydrated } from "@/stores/StoreProvider";
import { preferenceSelectors } from "@/stores/preferences";
import { VolumeSlider } from "./VolumeSlider";
import styles from "./Settings.module.css";

const languageOptions = { en: { label: "English" } } as const;

export function SettingChoice<Value extends string>({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: Value;
  options: Readonly<Record<Value, { label: string }>>;
  onChange: (value: Value) => void;
}) {
  const keys = Object.keys(options) as Value[];

  return (
    <div className={keys.length === 1 ? styles.row : `${styles.row} ${styles.choice}`}>
      {keys.length === 1 ? (
        <>
          <span className={styles.label}>{label}</span>
          <span className={styles.value}>{options[value].label}</span>
        </>
      ) : (
        <>
          <label className={styles.label} htmlFor={id}>{label}</label>
          <div className={styles.select}>
            <select
              id={id}
              value={value}
              onChange={(event) => {
                const selected = keys.find((key) => key === event.currentTarget.value);
                if (selected) onChange(selected);
              }}
            >
              {keys.map((key) => <option key={key} value={key}>{options[key].label}</option>)}
            </select>
            <span className={styles.selection} aria-hidden="true">
              {keys.map(key => (
                <span key={key} data-selected={key === value}>{options[key].label}</span>
              ))}
            </span>
            <ChevronDown size={15} aria-hidden="true" />
          </div>
        </>
      )}
    </div>
  );
}

export function SettingsForm() {
  const environment = usePreferences(preferenceSelectors.environment);
  const colorMode = usePreferences(preferenceSelectors.colorMode);
  const displayStyle = usePreferences(preferenceSelectors.displayStyle);
  const language = usePreferences(preferenceSelectors.language);
  const animation = usePreferences(preferenceSelectors.animation);
  const motion = useMotionPreference();
  const audioMuted = usePreferences(preferenceSelectors.audioMuted);
  const audioVolume = usePreferences(preferenceSelectors.audioVolume);
  const savePreferences = usePreferences((state) => state.updatePreferences);
  const hydrated = usePreferencesHydrated();
  const [saveFailed, setSaveFailed] = useState(false);
  const volumePercent = Math.round(audioVolume * 100);

  function updatePreferences(changes: Parameters<typeof savePreferences>[0]) {
    const saved = savePreferences(changes);
    if (saved !== undefined) setSaveFailed(!saved);
  }

  return (
    <div className={styles.settings}>
      <StatusMessage className={styles.saveStatus}
        message={saveFailed ? "Changes apply for this visit. This browser couldn't save them." : null} />
      <fieldset className={styles.group} disabled={!hydrated}>
        <legend>Appearance</legend>
        <SettingChoice id="environment" label="Environment" value={environment} options={environmentOptions}
          onChange={(environment) => updatePreferences({ environment })} />
        <SettingChoice id="color-mode" label="Color mode" value={colorMode} options={colorModes}
          onChange={(colorMode) => changeTheme(motion, () => updatePreferences({ colorMode }))} />
        <SettingChoice id="display-style" label="Calligraphy" value={displayStyle} options={nameDisplayStyles}
          onChange={(displayStyle) => updatePreferences({ displayStyle })} />
        <SettingChoice id="motion" label="Motion" value={animation} options={animationOptions}
          onChange={(animation) => updatePreferences({ animation })} />
      </fieldset>

      <AmbientControls />

      <fieldset className={styles.group} disabled={!hydrated}>
        <legend>Language</legend>
        <SettingChoice id="language" label="Text language" value={language} options={languageOptions}
          onChange={(language) => updatePreferences({ language })} />
      </fieldset>

      <fieldset className={styles.group} disabled={!hydrated}>
        <legend>Pronunciation audio</legend>
        <label className={styles.row}>
          <span className={styles.label}>Mute playback</span>
          <input type="checkbox" checked={audioMuted}
            onChange={(event) => updatePreferences({ audioMuted: event.currentTarget.checked })} />
        </label>
        <VolumeSlider id="audio-volume" label="Volume" value={volumePercent}
          onChange={percent => updatePreferences({ audioVolume: percent / 100 })} />
      </fieldset>
    </div>
  );
}
