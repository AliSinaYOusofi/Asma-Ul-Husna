"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDown, Hourglass } from "lucide-react";
import { AmbientControls } from "@/features/audio/AmbientControls";
import { StatusMessage } from "@/features/navigation/StatusMessage";
import { colorModes } from "@/features/appearance/color-modes";
import { changeTheme } from "@/features/appearance/changeTheme";
import { animationOptions } from "@/features/appearance/motion";
import { environmentOptions } from "@/features/environments/options";
import { nameDisplayStyles } from "@/features/names/display-styles";
import { languageOptions, resolveLocale } from "@/i18n/locales";
import { getPathname, usePathname, useRouter } from "@/i18n/navigation";
import { useMotionPreference, usePreferences, usePreferencesHydrated } from "@/stores/StoreProvider";
import { preferenceSelectors } from "@/stores/preferences";
import { VolumeSlider } from "./VolumeSlider";
import styles from "./Settings.module.css";

export function SettingChoice<Value extends string>({
  id,
  label,
  value,
  options,
  getOptionLabel = key => options[key].label,
  pending,
  getOptionAttributes,
  onChange,
}: {
  id: string;
  label: string;
  value: Value;
  options: Readonly<Record<Value, { label: string }>>;
  getOptionLabel?: (key: Value) => string;
  pending?: boolean;
  getOptionAttributes?: (key: Value) => { lang?: string; dir: "ltr" | "rtl" | "auto" };
  onChange: (value: Value) => void;
}) {
  const keys = Object.keys(options) as Value[];
  const Icon = pending ? Hourglass : ChevronDown;

  return (
    <div className={keys.length === 1 ? styles.row : `${styles.row} ${styles.choice}`}>
      {keys.length === 1 ? (
        <>
          <span className={styles.label}>{label}</span>
          <span className={styles.value}>{getOptionLabel(value)}</span>
        </>
      ) : (
        <>
          <label className={styles.label} htmlFor={id}>{label}</label>
          <div className={styles.select}>
            <select
              id={id}
              value={value}
              disabled={pending}
              aria-busy={pending || undefined}
              onChange={(event) => {
                const selected = keys.find((key) => key === event.currentTarget.value);
                if (selected) onChange(selected);
              }}
            >
              {keys.map((key) => (
                <option key={key} value={key} {...getOptionAttributes?.(key)}>
                  {getOptionLabel(key)}
                </option>
              ))}
            </select>
            <span className={styles.selection} aria-hidden="true">
              {keys.map(key => (
                <span key={key} data-selected={key === value}>
                  {getOptionAttributes
                    ? <bdi {...getOptionAttributes(key)}>{getOptionLabel(key)}</bdi>
                    : getOptionLabel(key)}
                </span>
              ))}
            </span>
            <Icon size={15} aria-hidden="true" />
          </div>
        </>
      )}
    </div>
  );
}

export function SettingsForm({ id, onLanguageSwitch }: { id: string; onLanguageSwitch: (path: string) => void }) {
  const t = useTranslations("Common");
  const settings = useTranslations("Settings");
  const environment = usePreferences(preferenceSelectors.environment);
  const colorMode = usePreferences(preferenceSelectors.colorMode);
  const displayStyle = usePreferences(preferenceSelectors.displayStyle);
  const language = resolveLocale(useLocale());
  const [switchingLanguage, startLanguageSwitch] = useTransition();
  const [selectedLanguage, setSelectedLanguage] = useOptimistic(language);
  const pathname = usePathname();
  const router = useRouter();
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
        message={saveFailed ? t("settingsSaveFailed") : null} />
      <fieldset className={styles.group} disabled={!hydrated}>
        <legend>{settings("appearance")}</legend>
        <SettingChoice id={`${id}-environment`} label={settings("environment")} value={environment} options={environmentOptions}
          getOptionLabel={key => settings(`environments.${key}`)}
          onChange={(environment) => updatePreferences({ environment })} />
        <SettingChoice id={`${id}-color-mode`} label={settings("colorMode")} value={colorMode} options={colorModes}
          getOptionLabel={key => settings(`colorModes.${key}`)}
          onChange={(colorMode) => changeTheme(motion, () => updatePreferences({ colorMode }))} />
        <SettingChoice id={`${id}-display-style`} label={settings("calligraphy")} value={displayStyle} options={nameDisplayStyles}
          onChange={(displayStyle) => updatePreferences({ displayStyle })} />
        <SettingChoice id={`${id}-motion`} label={settings("motion")} value={animation} options={animationOptions}
          getOptionLabel={key => settings(`motionOptions.${key}`)}
          onChange={(animation) => updatePreferences({ animation })} />
      </fieldset>

      <AmbientControls />

      <fieldset className={styles.group} disabled={!hydrated}>
        <legend>{settings("language")}</legend>
        <SettingChoice id={`${id}-language`} label={settings("textLanguage")} value={selectedLanguage} options={languageOptions}
          pending={switchingLanguage}
          getOptionAttributes={(locale) => ({ lang: locale, dir: languageOptions[locale].dir })}
          onChange={(locale) => {
            if (switchingLanguage || locale === language) return;
            // Read the live fragment and keep repeated query keys and their original encoding.
            const { search, hash } = window.location;
            onLanguageSwitch(getPathname({ locale, href: pathname }));
            startLanguageSwitch(() => {
              setSelectedLanguage(locale);
              router.replace(pathname + search + hash, { locale, scroll: false });
            });
          }} />
      </fieldset>

      <fieldset className={styles.group} disabled={!hydrated}>
        <legend>{settings("pronunciationAudio")}</legend>
        <label className={styles.row}>
          <span className={styles.label}>{settings("mutePlayback")}</span>
          <input type="checkbox" checked={audioMuted}
            onChange={(event) => updatePreferences({ audioMuted: event.currentTarget.checked })} />
        </label>
        <VolumeSlider id={`${id}-audio-volume`} label={settings("volume")} value={volumePercent}
          onChange={percent => updatePreferences({ audioVolume: percent / 100 })} />
      </fieldset>
    </div>
  );
}
