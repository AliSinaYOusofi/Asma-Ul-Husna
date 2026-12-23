import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parse } from "@formatjs/icu-messageformat-parser";
import reference from "../messages/en.json" with { type: "json" };
import template from "../messages/template.json" with { type: "json" };
import { defaultLocale, locales } from "./locales.ts";
import { withMessageFallback } from "./messages.ts";

const english = { menu: { label: "Menu", back: "Back" } };

test("partial catalogs preserve translated labels and fill only missing values", () => {
  const partial = { menu: { label: "\u200fالقائمة", extra: "unused" } };
  const result = withMessageFallback(english, partial);
  assert.deepEqual(result, { menu: { label: "\u200fالقائمة", back: "Back" } });
  assert.equal(english.menu.label, "Menu");
  assert.equal(partial.menu.back, undefined);
});

test("invalid roots, namespaces and inherited messages cannot override English", () => {
  for (const value of [null, undefined, 0, [], "wrong shape", Object.create({ menu: { label: "inherited" } })]) {
    assert.deepEqual(withMessageFallback(english, value), english);
    assert.deepEqual(withMessageFallback(english, { menu: value }), english);
  }
});

test("blank, invisible and non-text messages fall back to English", () => {
  for (const label of ["", " \n", "\u200f\u200b", "\u2066 \u2069", false, 1, null, {}, []]) {
    assert.deepEqual(withMessageFallback(english, { menu: { label } }), english);
  }
});

test("invalid ICU syntax, changed placeholders and missing tags fall back per key", () => {
  const source = { greeting: "Hello {name}", help: "<link>Help</link>", label: "Menu" };
  for (const greeting of ["Hello {name", "Hi", "Hi {other}", "{name, number}"]) {
    const translated = { greeting, help: "<other>Help</other>", label: "OK" };
    assert.deepEqual(withMessageFallback(source, translated), { ...source, label: "OK" });
  }
});

test("unsafe rich links and incompatible number styles fall back independently", () => {
  const source = { links: "<a>A</a> <b>B</b>", count: "{n, number}", label: "OK" };
  for (const links of ["<a><b>B</b></a>", "<a></a> <b>B</b>", "{a}<a>A</a> <b>B</b>"]) {
    const values = { links, count: "{n, number, ::currency}", label: "X" };
    assert.deepEqual(withMessageFallback(source, values), { ...source, label: "X" });
  }
  const reordered = { ...source, links: "<b>B</b> <a>A</a>" };
  assert.deepEqual(withMessageFallback(source, reordered), reordered);
});

test("blank branches, changed plural math and invisible rich text fall back per key", () => {
  const source = { count: reference.Bookmarks.savedCount, next: reference.Study.caughtUp };
  for (const count of [
    "{count, plural, one {} other {#}}",
    "{count, plural, zero { \u200f } other {#}}",
    "{count, plural, offset:1 other {#}}",
    "{count, selectordinal, other {#}}",
  ]) {
    assert.deepEqual(withMessageFallback(source, { count, next: "<time> </time>{date}" }), source);
  }
});

test("translations may reorder arguments and use different plural categories", () => {
  const source = { items: "{name}: {count, plural, one {one} other {#}}" };
  const translated = { items: "{count, plural, zero {0} two {2} other {#}} — {name}" };
  assert.deepEqual(withMessageFallback(source, translated), translated);
});

test("the template mirrors all English keys and English messages parse", () => {
  const skeleton = JSON.stringify(reference, (key, value) => {
    assert.ok(!key.includes("."), `Nested keys must be objects: ${key}`);
    if (typeof value === "string") {
      assert.ok(value.trim(), `Empty English message: ${key}`);
      parse(value);
      return "";
    }
    assert.ok(value && typeof value === "object" && !Array.isArray(value), key);
    return value;
  });
  assert.deepEqual(template, JSON.parse(skeleton));
});

function checkTranslation(source, translation, path) {
  assert.ok(translation && typeof translation === "object" && !Array.isArray(translation), path);
  for (const [key, value] of Object.entries(translation)) {
    const location = `${path}.${key}`;
    assert.ok(Object.hasOwn(source, key), `Unknown key: ${location}`);
    if (typeof source[key] !== "string") checkTranslation(source[key], value, location);
    else if (value !== "") {
      const result = withMessageFallback({ text: source[key] }, { text: value });
      assert.equal(result.text, value, `Invalid translation or placeholders: ${location}`);
    }
  }
}

for (const locale of locales) {
  if (locale === defaultLocale) continue;
  test(`${locale} messages can be partial but must match the English structure`, () => {
    const file = new URL(`../messages/${locale}.json`, import.meta.url);
    checkTranslation(reference, JSON.parse(readFileSync(file, "utf8")), locale);
  });
}
