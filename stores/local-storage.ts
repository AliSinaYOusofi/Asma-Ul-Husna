import type { PersistStorage, StorageValue } from "zustand/middleware";

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseStoredValue(raw: string | null): StorageValue<unknown> | null {
  if (raw === null) return null;

  try {
    const value: unknown = JSON.parse(raw);
    if (!isRecord(value)) return null;

    const version = value.version === undefined ? 0 : value.version;
    if (typeof version !== "number" || !Number.isSafeInteger(version) || version < 0) {
      return null;
    }

    return { state: Object.hasOwn(value, "state") ? value.state : undefined, version };
  } catch {
    return null;
  }
}

export function versionedLocalStorage(version: number): PersistStorage<unknown, boolean> & {
  readChangedState: (key: string) => unknown;
} {
  const observed = new Map<string, string | null>();

  function read(key: string) {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(key);
      const changed = raw !== observed.get(key);
      const stored = raw === null ? { state: {}, version } : parseStoredValue(raw);
      observed.set(key, raw);
      const value = stored && (stored.version ?? 0) <= version ? stored : null;
      return { value, changed };
    } catch {
      return null;
    }
  }

  return {
    getItem(key) {
      return read(key)?.value ?? null;
    },
    readChangedState(key) {
      const snapshot = read(key);
      if (snapshot?.changed) return snapshot.value?.state;
    },
    setItem(key, value) {
      if (typeof window === "undefined") return false;
      try {
        const storage = window.localStorage;
        const existing = parseStoredValue(storage.getItem(key));
        if ((existing?.version ?? 0) > version) return false;
        const serialized = JSON.stringify(value);
        storage.setItem(key, serialized);
        observed.set(key, serialized);
        return true;
      } catch {
        // Keep the store usable for this session when storage is blocked or full.
        return false;
      }
    },
    removeItem(key) {
      if (typeof window === "undefined") return false;
      try {
        const storage = window.localStorage;
        const existing = parseStoredValue(storage.getItem(key));
        if ((existing?.version ?? 0) > version) return false;
        storage.removeItem(key);
        observed.set(key, null);
        return true;
      } catch {
        return false;
      }
    },
  };
}
