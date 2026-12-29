import assert from "node:assert/strict";
import { test } from "node:test";
import { createJiti } from "jiti";
import { versionedLocalStorage } from "./local-storage.ts";

function withStorage(context) {
  const entries = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, "window");
  const value = {
    localStorage: {
      getItem: (key) => entries.get(key) ?? null,
      setItem: (key, value) => entries.set(key, value),
      removeItem: (key) => entries.delete(key),
    },
  };
  Object.defineProperty(globalThis, "window", { configurable: true, value });
  context.after(() => {
    if (original) Object.defineProperty(globalThis, "window", original);
    else delete globalThis.window;
  });
  return entries;
}

test("legacy languages are discarded while valid settings survive migration and reload", async (context) => {
  const { createPreferencesStore, preferenceStorage } = await createJiti(import.meta.url).import("./preferences.ts");
  const { key, version } = preferenceStorage;
  const entries = withStorage(context);
  for (const language of ["en", "tr", "ar", "xx", "__proto__", null, ["ar"], {}]) {
    const state = { language, colorMode: "dark", audioVolume: 2, audioMuted: true };
    entries.set(key, JSON.stringify({ version: 1, state }));
    const store = createPreferencesStore();
    const defaults = store.getState().preferences;
    await store.persist.rehydrate();
    const expected = { ...defaults, colorMode: "dark", audioMuted: true };
    assert.equal("language" in store.getState().preferences, false);
    assert.deepEqual(store.getState().preferences, expected);
    assert.deepEqual(JSON.parse(entries.get(key)), { version, state: expected });
    const reloaded = createPreferencesStore();
    await reloaded.persist.rehydrate();
    assert.deepEqual(reloaded.getState().preferences, expected);
  }
});

test("stale language fields cannot return through another tab or a failed write", async (context) => {
  const { createPreferencesStore, preferenceStorage } = await createJiti(import.meta.url).import("./preferences.ts");
  const { key, version } = preferenceStorage;
  const entries = withStorage(context);
  const store = createPreferencesStore();
  entries.set(key, JSON.stringify({ state: { language: "tr", audioMuted: true } }));
  await store.persist.rehydrate();
  assert.equal(store.getState().preferences.audioMuted, true);
  assert.equal("language" in JSON.parse(entries.get(key)).state, false);

  entries.set(key, JSON.stringify({ version, state: { language: "ar", colorMode: "dark" } }));
  assert.equal(store.getState().updatePreferences({ audioVolume: 0.5 }), true);
  assert.equal(store.getState().preferences.colorMode, "dark");
  assert.equal("language" in JSON.parse(entries.get(key)).state, false);
  context.mock.method(window.localStorage, "setItem", () => { throw new Error("Storage unavailable"); });
  assert.equal(store.getState().updatePreferences({ audioMuted: true }), false);
  assert.equal(store.getState().preferences.audioMuted, true);
  assert.equal("language" in store.getState().preferences, false);
  assert.equal(store.saveFailed.getState(), true);
  assert.equal(store.getState().updatePreferences({ audioMuted: true }), undefined);
  assert.equal(store.saveFailed.getState(), true);
  context.mock.restoreAll();
  assert.equal(store.getState().updatePreferences({ audioVolume: 0.4 }), true);
  assert.equal(store.saveFailed.getState(), false);
});

test("independent storage adapters detect edits and clearing exactly once", (context) => {
  withStorage(context);
  const first = versionedLocalStorage(1);
  const second = versionedLocalStorage(1);
  const key = "preferences";

  assert.deepEqual(second.getItem(key), { version: 1, state: {} });
  assert.equal(second.readChangedState(key), undefined);
  assert.equal(first.setItem(key, { version: 1, state: { colorMode: "dark" } }), true);
  assert.equal(first.readChangedState(key), undefined);
  assert.deepEqual(second.readChangedState(key), { colorMode: "dark" });
  assert.equal(second.readChangedState(key), undefined);
  first.removeItem(key);
  assert.deepEqual(second.readChangedState(key), {});
});

test("future envelopes are protected even when their payload structure changes", (context) => {
  const entries = withStorage(context);
  const storage = versionedLocalStorage(1);
  const key = "progress";
  const future = '{"version":2,"data":{"bookmarks":[80]}}';
  entries.set(key, future);

  assert.equal(storage.getItem(key), null);
  assert.equal(storage.setItem(key, { version: 1, state: {} }), false);
  storage.removeItem(key);
  assert.equal(entries.get(key), future);
});

test("versionless data is readable and broken JSON does not throw", (context) => {
  const entries = withStorage(context);
  const storage = versionedLocalStorage(1);
  const key = "preferences";
  entries.set(key, '{"state":{"audioMuted":true}}');
  assert.deepEqual(storage.getItem(key), { version: 0, state: { audioMuted: true } });
  entries.set(key, "{");
  assert.equal(storage.getItem(key), null);
});

test("failed writes do not cause the last successful snapshot to be replayed", (context) => {
  const entries = withStorage(context);
  const storage = versionedLocalStorage(1);
  const key = "preferences";
  const previous = '{"version":1,"state":{"audioMuted":true}}';
  entries.set(key, previous);
  storage.getItem(key);
  context.mock.method(window.localStorage, "setItem", () => { throw new Error("Storage quota exceeded"); });

  assert.equal(storage.setItem(key, { version: 1, state: { audioMuted: false } }), false);
  assert.equal(entries.get(key), previous);
  assert.equal(storage.readChangedState(key), undefined);
});
