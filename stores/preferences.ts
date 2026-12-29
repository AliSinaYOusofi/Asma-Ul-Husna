import { persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import {
  colorModes,
  defaultColorMode,
  type ColorMode,
} from "../features/appearance/color-modes";
import { animationOptions, defaultAnimation, type AnimationPreference } from "../features/appearance/motion";
import {
  defaultEnvironment,
  environmentOptions,
  type EnvironmentId,
} from "../features/environments/options";
import {
  defaultNameDisplayStyle,
  nameDisplayStyles,
  type NameDisplayStyleId,
} from "../features/names/display-styles";
import { isRecord, versionedLocalStorage } from "./local-storage";
import {
  autoPlayDurationUnits,
  autoPlayPaceOptions,
  autoPlayTransitions,
  defaultAutoPlaySettings,
  getCustomAutoPlayReadingMs,
  type AutoPlaySettings,
  type CustomAutoPlayPace,
} from "../features/names/autoPlaySettings";

type Preferences = Readonly<{
  environment: EnvironmentId;
  colorMode: ColorMode;
  displayStyle: NameDisplayStyleId;
  animation: AnimationPreference;
  audioMuted: boolean;
  audioVolume: number;
  autoPlayPace: AutoPlaySettings["pace"];
  autoPlayCustomPace: CustomAutoPlayPace;
  autoPlayTransition: AutoPlaySettings["transition"];
}>;

type PreferencesState = {
  preferences: Preferences;
  updatePreferences: (changes: Partial<Preferences>) => boolean | undefined;
};

// Version 2 drops the legacy language field. next-intl owns the locale and its cookie.
export const preferenceStorage = { key: "asma-ul-husna.preferences", version: 2 } as const;
const defaults: Preferences = {
  environment: defaultEnvironment,
  colorMode: defaultColorMode,
  displayStyle: defaultNameDisplayStyle,
  animation: defaultAnimation,
  audioMuted: false,
  audioVolume: 1,
  autoPlayPace: defaultAutoPlaySettings.pace,
  autoPlayCustomPace: defaultAutoPlaySettings.customPace,
  autoPlayTransition: defaultAutoPlaySettings.transition,
};

function hasKey<T extends object>(options: T, key: unknown): key is keyof T {
  return typeof key === "string" && Object.hasOwn(options, key);
}

function validateCustomPace(value: unknown, fallback: CustomAutoPlayPace): CustomAutoPlayPace {
  if (!isRecord(value)) return fallback;
  const { amount, unit } = value;
  if (typeof amount !== "number" || !hasKey(autoPlayDurationUnits, unit)) return fallback;
  if (amount === fallback.amount && unit === fallback.unit) return fallback;
  const customPace = { amount, unit };
  return getCustomAutoPlayReadingMs(customPace) === null ? fallback : customPace;
}

function validatePreferences(value: unknown, fallback = defaults): Preferences {
  if (!isRecord(value)) return fallback;

  const {
    environment, colorMode, displayStyle, animation, audioMuted, audioVolume,
    autoPlayPace, autoPlayCustomPace, autoPlayTransition,
  } = value;
  return {
    environment: hasKey(environmentOptions, environment) ? environment : fallback.environment,
    colorMode: hasKey(colorModes, colorMode) ? colorMode : fallback.colorMode,
    displayStyle: hasKey(nameDisplayStyles, displayStyle) ? displayStyle : fallback.displayStyle,
    animation: hasKey(animationOptions, animation) ? animation : fallback.animation,
    audioMuted: typeof audioMuted === "boolean" ? audioMuted : fallback.audioMuted,
    audioVolume:
      typeof audioVolume === "number" && audioVolume >= 0 && audioVolume <= 1
        ? audioVolume
        : fallback.audioVolume,
    autoPlayPace: hasKey(autoPlayPaceOptions, autoPlayPace) ? autoPlayPace : fallback.autoPlayPace,
    autoPlayCustomPace: validateCustomPace(autoPlayCustomPace, fallback.autoPlayCustomPace),
    autoPlayTransition: hasKey(autoPlayTransitions, autoPlayTransition) ? autoPlayTransition : fallback.autoPlayTransition,
  };
}

export function createPreferencesStore() {
  const { key, version } = preferenceStorage;
  const storage = versionedLocalStorage(version);
  // Share write failures across locale layouts without persisting the warning.
  const saveFailed = createStore<boolean>(() => false);

  const store = createStore<PreferencesState>()(
    persist(
      (set, get) => ({
        preferences: defaults,
        updatePreferences: (changes) => {
          const current = get().preferences;
          const stored = storage.readChangedState(key);
          const base = stored === undefined ? current : validatePreferences(stored);
          const preferences = validatePreferences(changes, base);
          if (Object.keys(preferences).some((field) => {
            const preference = field as keyof Preferences;
            return preferences[preference] !== current[preference];
          })) {
            const saved = set({ preferences }) === true;
            saveFailed.setState(!saved);
            return saved;
          }
        },
      }),
      {
        name: key,
        version,
        storage,
        skipHydration: true,
        partialize: ({ preferences }) => preferences,
        migrate: (stored) => validatePreferences(stored),
        merge: (stored, current) => ({
          ...current,
          preferences: stored === undefined ? current.preferences : validatePreferences(stored),
        }),
      },
    ),
  );
  return Object.assign(store, { saveFailed });
}

export const preferenceSelectors = {
  environment: (state: PreferencesState) => state.preferences.environment,
  colorMode: (state: PreferencesState) => state.preferences.colorMode,
  displayStyle: (state: PreferencesState) => state.preferences.displayStyle,
  animation: (state: PreferencesState) => state.preferences.animation,
  audioMuted: (state: PreferencesState) => state.preferences.audioMuted,
  audioVolume: (state: PreferencesState) => state.preferences.audioVolume,
  autoPlayPace: (state: PreferencesState) => state.preferences.autoPlayPace,
  autoPlayCustomPace: (state: PreferencesState) => state.preferences.autoPlayCustomPace,
  autoPlayTransition: (state: PreferencesState) => state.preferences.autoPlayTransition,
};
