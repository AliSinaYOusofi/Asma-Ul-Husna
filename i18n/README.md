# Add a new language

English is the default. Turkish, Arabic and Bosnian are already registered. For an existing language, follow the [UI guide](../messages/README.md) or the [99 Names guide](../data/names/README.md#contributing-meanings-and-explanations).

## Request a language

[Open a GitHub issue](https://github.com/AliSinaYOusofi/Asma-Ul-Husna/issues/new) titled **Add support for [language]**. Include the name as speakers write it, whether it reads left to right or right to left, and the language code if you know it. Mention any regional or writing-system differences that matter.

That's all you need to do to request a language. The remaining steps are for the person making the code changes.

## Register the language

The steps below use `it` as an example. Substitute your language code consistently. The [proxy](../proxy.ts) currently matches two lowercase letters. For a longer or regional code, update the matcher and routing tests in the same change.

1. Create `messages/it.json` from the [blank UI template](../messages/template.json). Create `data/names/translations/it.json` containing `{}`. Both files must exist even if you only translate one of them.
2. In [locales.ts](locales.ts), append `"it"` to `locales`. Add an `it` entry to `languageOptions` with the language’s native name in `label` and either `dir: "ltr"` or `dir: "rtl"`. Keep `defaultLocale` set to English.
3. In [request.ts](request.ts), add `it: () => import("../messages/it.json"),` inside `loadMessages`. This loads the UI messages.
4. In [catalog.ts](../data/names/catalog.ts), add `import it from "./translations/it.json" with { type: "json" };` alongside the other language imports. Add `it` to `contributorCatalogs` so Name translations reach the reader, directory and study pages.
5. Add the expected direction to [locales.test.mjs](locales.test.mjs). Check [routing.test.mjs](routing.test.mjs) for examples that assume your language is unsupported. For instance, registering French requires replacing the `fr-FR` fallback case with an unsupported language.

Registration makes the language selectable in Settings even before any text is translated. Use valid JSON in both files. A zero-byte file cannot be loaded. Routes and static pages use the shared locale list. The sitemap includes them when `SITE_URL` is configured.

## Verify the change

Run these commands in the folder containing `package.json`. Run `npm ci` first if you haven't installed dependencies. Routing tests use the production build, so run them last.

```sh
npm run check:i18n
npm run check:names
npm run lint
npm run build
npm run check:routing
```

Start `npm run dev` and open `http://localhost:3000/it/names`, replacing `it` with your code. Include the following checks in your pull request.

- Open `/en/names/ar-rahman?test=1#settings` and change **Text language**. Check that only the language code changes in the address and Settings stays open. Reload and check the selected language.
- Inspect the page’s `<html lang>` and `dir`. Check fonts, punctuation, numbers, long labels and English fallback on both narrow and wide screens.
- Check the menu, Settings, reader arrows, keyboard navigation and swipes in the chosen direction. Arabic Names should remain RTL and Latin transliterations LTR.
- Open a missing page such as `/it/missing`. Confirm the 404 page and its return link use the selected language.
