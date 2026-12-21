import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { getNameById, getNameBySlug, getNameTranslation, nameCatalogSources, names } from "./catalog.ts";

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
          assert.ok(field.text.trim());
          if (field.sourceUrl !== undefined) {
            assert.equal(new URL(field.sourceUrl).protocol, "https:");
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
