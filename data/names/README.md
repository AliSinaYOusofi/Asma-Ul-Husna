# Name catalog

The catalog uses the same 1–99 ordering as the artwork. IDs and slugs are permanent identifiers used by lookups, artwork URLs, Name pages, and saved progress. The slugs for #48 and #65 remain distinct when macrons are removed.

- Arabic text follows the two [readable artwork collections](../../reference/assets/readable/README.md) and the [collection's cited ordering](https://99namesofallah.name/). At-Tawwab (#80) has a sourced correction in the catalog. The site renders the corrected Arabic as text because both preserved SVGs omit the shadda on the wāw. [Qur’an 2:37](https://quran.com/2/37)
- Transliteration adapts the [Hadysylmy reference labels](../../reference/assets/hadysylmy/README.md) for reading. We use ʿ for ʿayn, ʾ for noninitial hamza, th for ث, and sh for ش. We double consonants with shadda, reflect article assimilation (Ash-Shahīd), and omit short case endings.
- Pronunciation recordings are original Ogg files from the [Wikimedia Commons pronunciation collection](https://commons.wikimedia.org/wiki/Category:Arabic_pronunciation_of_names_of_God_in_Islam). The catalog maps each Name ID to its numbered recording. The [source manifest](pronunciation-sources.json) preserves each file's description page and individual credit. All files are licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Playback requests the original file on demand without editing or transcoding it.
- The ordering identifies this project's collection. The [report in Sahih al-Bukhari](https://sunnah.com/bukhari:7392) gives the count without enumerating the Names.
- English meanings come from the project owner's supplied list. Explanations summarize the cited verse's immediate context. A reference marked `related-form` points to a related grammatical form or construction.

Use `getNameById` for numeric IDs, `getNameBySlug` for exact slugs, and `getNameTranslation` for an available locale. Each returns `undefined` when the requested entry is absent. An empty reference list means the catalog has no verse links for that Name yet. Run `npm run check:names` to check IDs, slugs, artwork alignment, and reference metadata.
