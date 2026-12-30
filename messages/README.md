# Translate the interface

**Prefer to send just the words?** [Suggest wording on GitHub](../README.md#suggest-wording-on-github). Include the screen and the exact label so a reviewer can find it. You can skip the file and command steps below.

This guide covers on-screen text and labels read aloud by screen readers. For meanings and explanations, use the [99 Names guide](../data/names/README.md#contributing-meanings-and-explanations).

## Edit your language file

1. Search [English](en.json) for the words you see. For **Text language**, the section is `Settings` and the label’s key is `textLanguage`. These names tell the app where to display the words.
2. Open the interface file for [Turkish](tr.json), [Arabic](ar.json) or [Bosnian](bs.json). Use the [blank template](template.json) to find the matching section and key. Leave English and the template unchanged.
3. Choose the matching case below. Use a comma between entries and leave the last entry without a comma.
   - **Only `{}` in the file** — replace it with the whole example.
   - **Other sections, no `Settings`** — copy the example without its outermost braces and add it inside the file’s existing braces.
   - **`Settings` already exists** — add only the `"textLanguage": ""` line inside it. If the label is already there, edit its wording in place.
4. Type your wording inside the quotes after `"textLanguage":`. Keep section names, keys and capitalization unchanged. Save the file as UTF-8 JSON without comments or duplicate keys.

### Example for Settings → Text language

```json
{
  "Settings": {
    "textLanguage": ""
  }
}
```

For other labels, follow the same steps with their own section and key. You can omit unfinished labels or leave their values as `""`. The app will show English for those labels.

## When the message contains symbols

Braces mark values the app fills in, such as a name or a number. Copy the complete message from English before changing the wording. The `…` below stands for omitted text. If you are unsure how a message works, leave it for a reviewer.

| In the English message | What to keep |
| --- | --- |
| `{name}`, `{count, number}` | Keep each name and format. Move the whole placeholder to fit your grammar. |
| `{count, plural, …}` | Choose the forms your language needs. Keep `count`, `plural`, `other` and any existing `offset`. Use `#` for the number. Give each form visible text or a number. |
| `<strong>…</strong>`, `<time>…</time>` | Keep tag names, nesting and matching pairs. Preserve empty tags such as `<sun></sun>` that insert links. |

See `Bookmarks.savedCount` and `Study.ready` in [English](en.json) for complete examples. The app handles direction and number formatting. Write in natural reading order.

## Check and submit a file change

1. If you have a [local copy of the project](../README.md#run-locally), run `npm run check:i18n` in the project folder after installing dependencies. An error like `ar.Settings.textLanguage` means the Arabic file, the `Settings` section and the `textLanguage` label. Compare it with English.
2. To preview locally, run `npm run dev` and open [the local site](http://localhost:3000). Choose **Settings → Text language**. On a phone, open the main menu first. Check that your wording appears and fits. For counts, try zero, one and several items.
3. Submit your file changes for review in a pull request. Mention the language, screens covered, checks you ran and any wording you would like a native speaker to review.
