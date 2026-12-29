"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useStore } from "zustand";
import { createStore, type StoreApi } from "zustand/vanilla";
import type { ReadingTiming } from "@/features/names/useAutoPlay";
import type { AnimationPreference } from "@/features/appearance/motion";
import { createPreferencesStore, preferenceSelectors, preferenceStorage } from "./preferences";
import { createProgressStore, progressStorage } from "./progress";

type Stores = {
  preferences: ReturnType<typeof createPreferencesStore>;
  progress: ReturnType<typeof createProgressStore>;
  speaking: StoreApi<boolean>;
  immersive: StoreApi<boolean>;
  autoPlayFocus: StoreApi<boolean>;
  readingTiming: StoreApi<ReadingTiming | null>;
};

const StoreContext = createContext<Stores | null>(null);
const MotionContext = createContext<AnimationPreference>("system");
const reduceMotion = "(prefers-reduced-motion: reduce)";

function subscribeToMotion(change: () => void) {
  const device = window.matchMedia(reduceMotion);
  device.addEventListener("change", change);
  return () => device.removeEventListener("change", change);
}

// Keep the saved choice separate so following the device never overwrites it.
function MotionProvider({ children }: { children: ReactNode }) {
  const preference = usePreferences(preferenceSelectors.animation);
  const reduced = useSyncExternalStore(subscribeToMotion, () => window.matchMedia(reduceMotion).matches, () => false);
  return <MotionContext.Provider value={reduced ? "reduced" : preference}>{children}</MotionContext.Provider>;
}

export function useMotionPreference() {
  return useContext(MotionContext);
}

function createSavedStores() {
  return { preferences: createPreferencesStore(), progress: createProgressStore() };
}

// Cached locale layouts share this tab's settings and progress, even if writes fail.
// Each server render still gets isolated stores.
let browserStores: ReturnType<typeof createSavedStores> | undefined;
function getSavedStores() {
  if (typeof window === "undefined") return createSavedStores();
  return browserStores ??= createSavedStores();
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [stores] = useState<Stores>(() => ({
    ...getSavedStores(),
    speaking: createStore(() => false),
    immersive: createStore(() => false),
    autoPlayFocus: createStore(() => false),
    readingTiming: createStore<ReadingTiming | null>(() => null),
  }));

  useEffect(() => {
    const { preferences, progress } = stores;
    if (!preferences.persist.hasHydrated()) void preferences.persist.rehydrate();
    if (!progress.persist.hasHydrated()) void progress.persist.rehydrate();

    function syncStorage(event: StorageEvent) {
      try {
        if (event.storageArea !== window.localStorage) return;
      } catch {
        return;
      }

      if (event.key === null || event.key === preferenceStorage.key) void preferences.persist.rehydrate();
      if (event.key === null || event.key === progressStorage.key) void progress.persist.rehydrate();
    }

    window.addEventListener("storage", syncStorage);
    return () => window.removeEventListener("storage", syncStorage);
  }, [stores]);

  return (
    <StoreContext.Provider value={stores}>
      <MotionProvider>{children}</MotionProvider>
    </StoreContext.Provider>
  );
}

function useStores() {
  const stores = useContext(StoreContext);
  if (!stores) throw new Error("Name stores require a StoreProvider.");
  return stores;
}

export function usePreferences<T>(selector: (state: ReturnType<Stores["preferences"]["getState"]>) => T): T {
  return useStore(useStores().preferences, selector);
}

export function usePreferencesSaveFailed() {
  return useStore(useStores().preferences.saveFailed);
}

export function usePreferencesHydrated(): boolean {
  const { persist } = useStores().preferences;
  return useSyncExternalStore(persist.onFinishHydration, persist.hasHydrated, () => false);
}

export function useSpeaking() {
  return useStore(useStores().speaking);
}

export function useSetSpeaking() {
  return useStores().speaking.setState;
}

export function useImmersive() {
  const store = useStores().immersive;
  return [useStore(store), store.setState] as const;
}

export function useAutoPlayFocus(): boolean {
  return useStore(useStores().autoPlayFocus);
}

export function useSetAutoPlayFocus() {
  return useStores().autoPlayFocus.setState;
}

export function useReadingTiming() {
  return useStore(useStores().readingTiming);
}

export function useSetReadingTiming() {
  return useStores().readingTiming.setState;
}

export function useProgress<T>(selector: (state: ReturnType<Stores["progress"]["getState"]>) => T): T {
  return useStore(useStores().progress, selector);
}

export function useProgressHydrated(): boolean {
  const { persist } = useStores().progress;
  return useSyncExternalStore(persist.onFinishHydration, persist.hasHydrated, () => false);
}

export function useProgressSaveFailed() {
  return useStore(useStores().progress.saveFailed);
}
