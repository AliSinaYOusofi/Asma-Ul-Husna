import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { test } from "node:test";
import { names } from "../../data/names/catalog.ts";
import { defaultNameDisplayStyle, nameDisplayStyles, resolveNameArtwork } from "./display-styles.ts";

test("each style resolves the matching original file and omits At-Tawwab artwork", () => {
  assert.equal(defaultNameDisplayStyle, "lateef");
  const publicDirectory = new URL("../../public/", import.meta.url);

  for (const [id, style] of Object.entries(nameDisplayStyles)) {
    assert.equal(style.id, id);
    assert.equal(style.kind, "svg");
    assert.ok(style.label.trim());

    for (const name of names) {
      const src = style.resolveAsset(name.id);
      const path = `assets/names/${id}/${String(name.id).padStart(2, "0")}.svg`;
      if (name.id === 80) {
        assert.equal(src, undefined);
        assert.equal(existsSync(new URL(path, publicDirectory)), false, path);
      } else {
        assert.equal(src, `/${path}`);
        assert.ok(statSync(new URL(path, publicDirectory)).isFile(), path);
      }
    }
  }
});

test("unknown or inherited style keys fall back to the default style safely", () => {
  for (const style of ["retired", "constructor", "__proto__"]) {
    assert.equal(resolveNameArtwork(style, 1), "/assets/names/lateef/01.svg");
    assert.equal(resolveNameArtwork(style, 80), undefined);
  }
  assert.equal(resolveNameArtwork("scheherazade", 1), "/assets/names/scheherazade/01.svg");
});

test("resolvers omit URLs for IDs outside the catalog", () => {
  for (const style of Object.values(nameDisplayStyles)) {
    for (const id of [0, 100, 1.5, NaN]) {
      assert.equal(style.resolveAsset(id), undefined);
    }
  }
});
