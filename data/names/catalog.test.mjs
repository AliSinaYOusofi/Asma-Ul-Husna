import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "typescript";
import { defaultLocale, locales } from "../../i18n/locales.ts";
import { getNameById, getNameBySlug, getNameTranslation, isUsableNameText, isValidNameSlugSegment, nameCatalogSources, names, parseNameSource, resolveNameTranslation } from "./catalog.ts";

test("Name sources must be absolute HTTPS links without credentials", () => {
  for (const value of [null, [], ["https://example.test"], "http://example.test", "https:relative",
    "https://user:pass@example.test", "https://", "https://example.test/\npath", "https://example.test\\path"]) {
    assert.equal(parseNameSource(value), undefined);
  }
  assert.equal(parseNameSource("HTTPS://EXAMPLE.TEST:443/a?b=1#c")?.href, "https://example.test/a?b=1#c");
});

test("Name fields fall back independently and retain their source and language", () => {
  const meaning = { text: "M", sourceUrl: "https://example.test/m" };
  const explanation = { text: " E ", sourceUrl: "https://example.test/e" };
  for (const text of [undefined, null, 42, "", " \t", "\u200b\u200f", "\0", "\u0085", "\u200b\u001f", "M\0", "\ud800"]) {
    const name = { translations: { en: { meaning }, ar: { meaning: { text }, explanation } } };
    const result = resolveNameTranslation(name, "ar", defaultLocale);
    assert.deepEqual(result.meaning, { ...meaning, locale: "en" });
    assert.deepEqual(result.explanation, { ...explanation, text: "E", locale: "ar" });
    assert.equal(resolveNameTranslation(name, "tr", defaultLocale).explanation, undefined);
    assert.equal(getNameTranslation(name, "ar").meaning.text, text);
  }
  const partial = { translations: { en: { meaning, explanation }, tr: { meaning: { text: "T" } } } };
  const result = resolveNameTranslation(partial, "tr", defaultLocale);
  assert.deepEqual(result.meaning, { text: "T", locale: "tr" });
  assert.deepEqual(result.explanation, { ...explanation, text: "E", locale: "en" });
});

// JSON.parse keeps only the last occurrence of a repeated ID or field.
function checkUniqueKeys(node, path) {
  if (!ts.isObjectLiteralExpression(node)) return;
  const seen = new Set();
  for (const { name, initializer } of node.properties) {
    const key = name.text;
    assert.ok(!seen.has(key), `Duplicate key: ${path}.${key}`);
    seen.add(key);
    checkUniqueKeys(initializer, `${path}.${key}`);
  }
}

test("contributor catalogs use permanent Name IDs and attach only supplied entries", () => {
  for (const locale of locales) {
    if (locale === defaultLocale) continue;
    const file = new URL(`./translations/${locale}.json`, import.meta.url);
    const raw = readFileSync(file, "utf8");
    const catalog = JSON.parse(raw);
    checkUniqueKeys(ts.parseJsonText(file.pathname, raw).statements[0].expression, locale);
    assert.ok(catalog && typeof catalog === "object" && !Array.isArray(catalog));
    for (const [id, entry] of Object.entries(catalog)) {
      assert.ok(names.some(name => String(name.id) === id), `Invalid ${locale} Name ID: ${id}`);
      assert.ok(entry && typeof entry === "object" && !Array.isArray(entry));
      assert.ok(Object.keys(entry).length, `Empty entry: ${locale}.${id}`);
      for (const [key, field] of Object.entries(entry)) {
        const path = `${locale}.${id}.${key}`;
        assert.ok(["meaning", "explanation"].includes(key), path);
        assert.ok(isUsableNameText(field?.text), path);
        if (field.sourceUrl !== undefined) assert.ok(parseNameSource(field.sourceUrl), path + ".sourceUrl");
        for (const prop of Object.keys(field)) assert.ok(["text", "sourceUrl"].includes(prop), `${path}.${prop}`);
      }
    }
    for (const name of names) assert.deepEqual(getNameTranslation(name, locale), catalog[name.id]);
  }
});

test("Name coverage counts only direct translations and verifies fallback", t => {
  const required = process.env.REQUIRE_NAME_LOCALE;
  const gaps = [];
  if (required) assert.ok(locales.includes(required), `Unknown locale: ${required}`);
  for (const locale of locales) {
    for (const key of ["meaning", "explanation"]) {
      const expected = names.filter(name => key === "meaning" || getNameTranslation(name, defaultLocale)?.[key]);
      const missing = expected.filter(name => !getNameTranslation(name, locale)?.[key]).map(name => name.id);
      for (const name of expected) {
        const field = resolveNameTranslation(name, locale, defaultLocale)[key];
        assert.equal(field?.locale, missing.includes(name.id) ? defaultLocale : locale, `${locale}.${name.id}.${key}`);
      }
      t.diagnostic(`${locale} ${key}: ${expected.length - missing.length}/${expected.length}`);
      if (locale === required && missing.length) gaps.push(`Missing ${locale} ${key} IDs: ${missing.join(", ")}`);
    }
  }
  assert.equal(gaps.length, 0, gaps.join("\n"));
});

test("Name URL segments must match a catalog slug after exactly one decode", () => {
  for (const { slug } of names) {
    assert.equal(isValidNameSlugSegment(slug), true, slug);
    assert.equal(isValidNameSlugSegment(slug.replace("-", "%2D")), true, slug);
  }
  for (const segment of ["", "unknown", "Ar-Rahman", "%", "%E0%A4", "ar%252Drahman", "ar-rahman%2F"]) {
    assert.equal(isValidNameSlugSegment(segment), false, segment);
  }
});

test("all 99 IDs are present in reading order and each slug is unique", () => {
  assert.deepEqual(names.map(({ id }) => id), Array.from({ length: 99 }, (_, i) => i + 1));
  assert.equal(new Set(names.map(({ slug }) => slug)).size, names.length);

  for (const name of names) {
    assert.match(name.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(name.transliteration.trim());
    assert.strictEqual(getNameById(name.id), name);
    assert.strictEqual(getNameBySlug(name.slug), name);
  }

  assert.equal(getNameById(0), undefined);
  assert.equal(getNameById(100), undefined);
  assert.equal(getNameBySlug("unknown-name"), undefined);
  assert.equal(getNameBySlug("al-majid-glorious")?.id, 48);
  assert.equal(getNameBySlug("al-majid-noble")?.id, 65);
});

test("Arabic text matches the preserved artwork with the sourced At-Tawwab correction", () => {
  for (const collection of ["Lateef", "ScheherazadeNew"]) {
    const url = new URL(`../../reference/assets/readable/${collection}/paths.json`, import.meta.url);
    const artwork = JSON.parse(readFileSync(url, "utf8"));

    assert.equal(artwork.length, names.length);
    for (const { id, arabic } of artwork) {
      if (id === 80) {
        assert.equal(arabic, "التَّوَابُ", `${collection} original At-Tawwab`);
        assert.equal(getNameById(id)?.arabic, "ٱلتَّوَّابُ");
        assert.ok(getNameById(id)?.quranReferences.some(({ sourceUrl }) =>
          sourceUrl === nameCatalogSources.arabicCorrections[80],
        ));
      } else {
        const withWasla = arabic.replace(/(^| وَ| )ال/gu, "$1ٱل");
        assert.equal(getNameById(id)?.arabic, withWasla, `${collection} name ${id}`);
      }
    }
  }
});

test("transliterations follow the catalog spelling conventions in reading order", () => {
  const expected = [
    "Ar-Raḥmān", "Ar-Raḥīm", "Al-Malik", "Al-Quddūs", "As-Salām",
    "Al-Muʾmin", "Al-Muhaymin", "Al-ʿAzīz", "Al-Jabbār", "Al-Mutakabbir",
    "Al-Khāliq", "Al-Bāriʾ", "Al-Muṣawwir", "Al-Ghaffār", "Al-Qahhār",
    "Al-Wahhāb", "Ar-Razzāq", "Al-Fattāḥ", "Al-ʿAlīm", "Al-Qābiḍ",
    "Al-Bāsiṭ", "Al-Khāfiḍ", "Ar-Rāfiʿ", "Al-Muʿizz", "Al-Mudhill",
    "As-Samīʿ", "Al-Baṣīr", "Al-Ḥakam", "Al-ʿAdl", "Al-Laṭīf",
    "Al-Khabīr", "Al-Ḥalīm", "Al-ʿAẓīm", "Al-Ghafūr", "Ash-Shakūr",
    "Al-ʿAliyy", "Al-Kabīr", "Al-Ḥafīẓ", "Al-Muqīt", "Al-Ḥasīb",
    "Al-Jalīl", "Al-Karīm", "Ar-Raqīb", "Al-Mujīb", "Al-Wāsiʿ",
    "Al-Ḥakīm", "Al-Wadūd", "Al-Majīd", "Al-Bāʿith", "Ash-Shahīd",
    "Al-Ḥaqq", "Al-Wakīl", "Al-Qawiyy", "Al-Matīn", "Al-Waliyy",
    "Al-Ḥamīd", "Al-Muḥṣī", "Al-Mubdiʾ", "Al-Muʿīd", "Al-Muḥyī",
    "Al-Mumīt", "Al-Ḥayy", "Al-Qayyūm", "Al-Wājid", "Al-Mājid",
    "Al-Wāḥid", "Al-Aḥad", "Aṣ-Ṣamad", "Al-Qādir", "Al-Muqtadir",
    "Al-Muqaddim", "Al-Muʾakhkhir", "Al-Awwal", "Al-Ākhir", "Aẓ-Ẓāhir",
    "Al-Bāṭin", "Al-Wālī", "Al-Mutaʿālī", "Al-Barr", "At-Tawwāb",
    "Al-Muntaqim", "Al-ʿAfuww", "Ar-Raʾūf", "Mālik al-Mulk", "Dhū al-Jalāl wa-l-Ikrām",
    "Al-Muqsiṭ", "Al-Jāmiʿ", "Al-Ghaniyy", "Al-Mughnī", "Al-Māniʿ",
    "Aḍ-Ḍārr", "An-Nāfiʿ", "An-Nūr", "Al-Hādī", "Al-Badīʿ",
    "Al-Bāqī", "Al-Wārith", "Ar-Rashīd", "Aṣ-Ṣabūr",
  ];
  assert.deepEqual(names.map(({ transliteration }) => transliteration), expected);
});

test("each name has an English meaning and Quranic references link to the specified verses", () => {
  for (const name of names) {
    assert.ok(getNameTranslation(name, "en")?.meaning?.text.trim(), `Missing English meaning for Name ${name.id}`);
    const sourceUrls = new Set();
    for (const { surah, ayah, sourceUrl, wording } of name.quranReferences) {
      assert.ok(Number.isInteger(surah) && surah >= 1 && surah <= 114);
      assert.ok(Number.isInteger(ayah) && ayah >= 1);
      assert.ok(wording === "name" || wording === "related-form");
      assert.equal(sourceUrl, `https://quran.com/${surah}/${ayah}`);
      assert.ok(!sourceUrls.has(sourceUrl));
      sourceUrls.add(sourceUrl);
    }

    for (const { meaning, explanation } of Object.values(name.translations)) {
      assert.ok(meaning || explanation);
      for (const field of [meaning, explanation]) {
        if (field) {
          assert.ok(isUsableNameText(field.text));
          if (field.sourceUrl !== undefined) {
            assert.ok(parseNameSource(field.sourceUrl));
          }
        }
      }
    }
  }

  const name = getNameById(1);
  for (const locale of ["und", "constructor", "toString", "__proto__"]) {
    assert.equal(getNameTranslation(name, locale), undefined);
  }
});

test("each pronunciation points to its numbered Commons recording and individual credit", () => {
  for (const { id, pronunciation } of names) {
    assert.ok(pronunciation, `Missing recording for Name ${id}`);
    const file = new URL(pronunciation.src);
    const page = new URL(pronunciation.sourceUrl);
    const filename = decodeURIComponent(file.pathname.split("/").at(-1));
    assert.equal(file.origin, "https://upload.wikimedia.org");
    assert.equal(page.origin, "https://commons.wikimedia.org");
    assert.equal(decodeURIComponent(page.pathname), `/wiki/File:${filename.replaceAll(" ", "_")}`);
    assert.match(filename, new RegExp(`^${String(id).padStart(2, "0")}[-_ ]`));
    assert.ok(pronunciation.credit.trim());
    assert.equal(pronunciation.licenseUrl, "https://creativecommons.org/licenses/by-sa/4.0/");
  }
});
