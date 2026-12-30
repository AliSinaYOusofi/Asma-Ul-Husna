# Name catalog

## Contributing meanings and explanations

**Prefer to send just the words?** [Suggest wording on GitHub](../../README.md#suggest-wording-on-github). Give the Name or its number, the language, your proposed meaning or explanation, and any source you used. You can skip the file and command steps below.

For buttons, labels and other interface text, follow the [UI guide](../../messages/README.md).

### Find the right Name

1. In the English interface, open **All 99 Names**. Find the Name and note its number. Use the same number in every language. For example, card **01** uses the key `"1"` in the file. Use digits 0–9 without leading zeros.
2. Open the Name to read the short meaning. Expand **Sources and credits** for any explanation. Some Names have no explanation. Keep the distinction between a Name and a related form in a verse.
3. To check the [source catalog](catalog.ts), look up the number in `identities` for the Name, `englishMeanings` for the meaning and `verseContent` for references and any explanation.

### Edit your language file

Open the Names file for [Turkish](translations/tr.json), [Arabic](translations/ar.json) or [Bosnian](translations/bs.json). Leave the Arabic spelling, transliteration, page address, ordering, references, artwork and recording credits unchanged.

This example is for **80, At-Tawwāb**. Use your Name’s number in place of `"80"`.

- If the file contains only `{}`, replace it with the whole example.
- If the file contains other Names and your number is missing, copy the example without its outermost braces. Add it inside the existing braces, separating entries with a comma.
- If your number already exists, edit inside its braces. Keep each number and field unique.

```json
{
  "80": {
    "meaning": { "text": "" },
    "explanation": { "text": "" }
  }
}
```

- Type your wording between the empty quotes after `"text"`. A `meaning` is a short phrase shown on cards and in study sessions. An `explanation` gives context in the reader.
- **Fill in or remove each unfinished line before submitting.** For a meaning alone, delete the `explanation` line and the comma at the end of the `meaning` line. For an explanation alone, delete the `meaning` line.
- Use plain text. To cite a source, add `"sourceUrl"` beside `"text"` in the field it supports. Use the full HTTPS address without a username or password.
- If neither field is ready, leave out the whole number. Blank text and entries like `"80": {}` fail the check. The app uses English for each missing field when available.

### Check and submit a file change

1. If you have a [local copy of the project](../../README.md#run-locally), run `npm run check:names` after installing dependencies. It checks numbers, duplicate keys, text and source addresses. A count such as `1/99` means one meaning has been contributed. Partial contributions are welcome.
2. To preview locally, run `npm run dev`, open [the local site](http://localhost:3000) and select your language in **Settings → Text language**. Check the meaning on the card and any explanation under **Sources and credits** on the Name page.
3. Submit your changes for review in a pull request. List the language, Name numbers, fields changed and sources consulted. Flag any interpretation that needs review.

### For maintainers checking a complete release

Set `REQUIRE_NAME_LOCALE` to the language code before running `npm run check:names`. This stricter check lists missing IDs for all 99 meanings and every explanation available in English.

## Sources and identifiers

The catalog uses the same 1–99 ordering as the artwork. IDs and slugs are permanent identifiers used by lookups, artwork URLs, Name pages, and saved progress. The slugs for #48 and #65 remain distinct when macrons are removed.

- Arabic text follows the two [readable artwork collections](../../reference/assets/readable/README.md) and the [collection's cited ordering](https://99namesofallah.name/). At-Tawwab (#80) has a sourced correction in the catalog. The site renders the corrected Arabic as text because both preserved SVGs omit the shadda on the wāw. [Qur’an 2:37](https://quran.com/2/37)
- Transliteration adapts the [Hadysylmy reference labels](../../reference/assets/hadysylmy/README.md) for reading. We use ʿ for ʿayn, ʾ for noninitial hamza, th for ث, and sh for ش. We double consonants with shadda, reflect article assimilation (Ash-Shahīd), and omit short case endings.
- Pronunciation recordings are original Ogg files from the [Wikimedia Commons pronunciation collection](https://commons.wikimedia.org/wiki/Category:Arabic_pronunciation_of_names_of_God_in_Islam). The catalog maps each Name ID to its numbered recording. The [source manifest](pronunciation-sources.json) preserves each file's description page and individual credit. All files are licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Playback requests the original file on demand without editing or transcoding it.
- The ordering identifies this project's collection. The [report in Sahih al-Bukhari](https://sunnah.com/bukhari:7392) gives the count without enumerating the Names.
- English meanings come from the project owner's supplied list. Explanations summarize the cited verse's immediate context. A reference marked `related-form` points to a related grammatical form or construction.

Use `getNameById` for numeric IDs, `getNameBySlug` for exact slugs, and `getNameTranslation` for an available locale. Each returns `undefined` when the requested entry is absent. An empty reference list means the catalog has no verse links for that Name yet. Run `npm run check:names` to check IDs, slugs, artwork alignment, and reference metadata.
