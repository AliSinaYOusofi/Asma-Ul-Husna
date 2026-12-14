"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useStore } from "zustand";
import { createStore, type StoreApi } from "zustand/vanilla";
import { createPreferencesStore, preferenceStorage } from "./preferences";
import { createProgressStore, progressStorage } from "./progress";

type Stores = {
  preferences: ReturnType<typeof createPreferencesStore>;
  progress: ReturnType<typeof createProgressStore>;
  autoPlayFocus: StoreApi<boolean>;
};

const StoreContext = createContext<Stores | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [stores] = useState<Stores>(() => ({
    preferences: createPreferencesStore(),
    progress: createProgressStore(),
    autoPlayFocus: createStore(() => false),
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

  return <StoreContext.Provider value={stores}>{children}</StoreContext.Provider>;
}

function useStores() {
  const stores = useContext(StoreContext);
  if (!stores) throw new Error("Name stores require a StoreProvider.");
  return stores;
}

export function usePreferences<T>(selector: (state: ReturnType<Stores["preferences"]["getState"]>) => T): T {
  return useStore(useStores().preferences, selector);
}

export function usePreferencesHydrated(): boolean {
  const { persist } = useStores().preferences;
  return useSyncExternalStore(persist.onFinishHydration, persist.hasHydrated, () => false);
}

export function useAutoPlayFocus(): boolean {
  return useStore(useStores().autoPlayFocus);
}

export function useSetAutoPlayFocus() {
  return useStores().autoPlayFocus.setState;
}

export function useProgress<T>(selector: (state: ReturnType<Stores["progress"]["getState"]>) => T): T {
  return useStore(useStores().progress, selector);
}

export function useProgressHydrated(): boolean {
  const { persist } = useStores().progress;
  return useSyncExternalStore(persist.onFinishHydration, persist.hasHydrated, () => false);
}
