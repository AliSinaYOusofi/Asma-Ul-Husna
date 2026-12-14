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
        assert.equal(getNameById(id)?.arabic, "التَّوَّابُ");
        assert.ok(getNameById(id)?.quranReferences.some(({ sourceUrl }) =>
          sourceUrl === nameCatalogSources.arabicCorrections[80],
        ));
      } else {
        assert.equal(getNameById(id)?.arabic, arabic, `${collection} name ${id}`);
      }
    }
  }
});

test("Latin labels match the attributed reference dataset", () => {
  const url = new URL("../../reference/assets/hadysylmy/paths.json", import.meta.url);
  const labels = JSON.parse(readFileSync(url, "utf8"));

  assert.equal(labels.length, names.length);
  for (const { id, name } of labels) {
    assert.equal(getNameById(id)?.transliteration, name, `Name ${id}`);
  }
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
