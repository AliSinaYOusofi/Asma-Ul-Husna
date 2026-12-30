import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { defaultLocale, getTextAttributes, isLocale, languageOptions, locales, resolveLocale } from "./locales.ts";

test("UI and display font ranges cover Turkish and Bosnian letters in both cases", () => {
  const letters = "abcçdefgğhıijklmnoöprsştuüvyzâîû";
  const upper = letters.toLocaleUpperCase("tr");
  assert.equal(upper, "ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZÂÎÛ");
  const bosnian = "čćđšž";
  const bosnianUpper = bosnian.toLocaleUpperCase("bs");
  assert.equal(bosnianUpper, "ČĆĐŠŽ");
  for (const font of ["inter", "cormorant-garamond"]) {
    const file = import.meta.resolve(`@fontsource-variable/${font}/wght.css`);
    const css = readFileSync(new URL(file), "utf8");
    const ranges = [...css.matchAll(/U\+([\dA-F?]+)(?:-([\dA-F]+))?/gi)]
      .map(([, start, end = start]) => [parseInt(start.replaceAll("?", "0"), 16), parseInt(end.replaceAll("?", "F"), 16)]);
    for (const letter of letters + upper + bosnian + bosnianUpper) {
      const code = letter.codePointAt(0);
      assert.ok(ranges.some(([lo, hi]) => lo <= code && code <= hi), `${font} lacks ${letter}`);
    }
  }
});

test("every configured locale resolves to itself and has a display direction", () => {
  assert.equal(new Set(locales).size, locales.length);
  assert.deepEqual(Object.keys(languageOptions).sort(), [...locales].sort());
  for (const locale of locales) {
    assert.ok(languageOptions[locale].label.trim());
    assert.equal(isLocale(locale), true);
    assert.equal(resolveLocale(locale), locale);
    assert.ok(["ltr", "rtl"].includes(languageOptions[locale].dir));
  }
});

test("English, Turkish and Bosnian read left to right, Arabic reads right to left", () => {
  for (const [locale, dir] of Object.entries({ en: "ltr", tr: "ltr", ar: "rtl", bs: "ltr" })) {
    assert.equal(resolveLocale(locale), locale);
    assert.equal(languageOptions[locale].dir, dir);
    assert.deepEqual(getTextAttributes(locale), { lang: locale, dir });
  }
});

test("missing, unsupported and malformed locale values fall back to English", () => {
  assert.equal(defaultLocale, "en");
  for (const value of [undefined, null, "", " ", "xx", "AR", "../ar", "__proto__", "constructor", ["ar"], {}]) {
    assert.equal(isLocale(value), false);
    assert.equal(resolveLocale(value), defaultLocale);
    assert.equal(languageOptions[resolveLocale(value)].dir, "ltr");
  }
});
