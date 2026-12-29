# Asma ul Husna

A free website for the 99 Names of Allah, with Arabic calligraphy, English meanings, pronunciation, bookmarks, and spaced review.

## Contribute translations

One label or one Name is enough. You can suggest wording directly on GitHub without installing anything.

### Suggest wording on GitHub

1. Sign in to GitHub and [open a new issue](https://github.com/AliSinaYOusofi/Asma-Ul-Husna/issues/new). An issue is a public note for the project team.
2. Give it a short title, such as **Turkish wording for Settings**. Copy the lines below into the description and replace the brackets.
3. Submit the issue for review. If you're unsure about a phrase, explain what you would like a reviewer to check.

```text
Language — [language you are writing in]
Where — [screen and label, or Name number and meaning or explanation]
Current wording — [copy what you see]
Suggested wording — [your text]
Source or context — [optional link or reason for the change]
```

If your language is missing from Settings, [request a new language](i18n/README.md#request-a-language).

### Edit the files yourself

- [Translate the interface](messages/README.md) covers labels, Settings, navigation, accessibility messages and plurals.
- [Translate the 99 Names](data/names/README.md#contributing-meanings-and-explanations) covers meanings, explanations, permanent IDs and sources.
- [Add a new language](i18n/README.md) covers registration, reading direction, fallback and testing.

For Turkish, Arabic or Bosnian, edit only the file for your language and type of content. Missing content uses English when available.

## Run locally

With Node.js and npm installed, open a terminal in the project folder containing `package.json`. Run the first command to install dependencies and the second to start the website.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Run `npm run lint`, `npx next typegen`, `npx tsc --noEmit`, `npm run check:names`, `npm run check:study`, `npm run check:stores`, and `npm run build` before release. Use `python scripts/check_assets.py` to audit the original artwork and reference previews.

## Release configuration

Set `SITE_URL` to the public site origin before building. The app uses it for canonical URLs, social cards, and the sitemap. With the variable absent, the app omits absolute URLs and serves an empty sitemap. The study, bookmarks, and settings pages are excluded from indexing.

Preferences and learning progress are stored on the device. The [Name catalog](data/names/README.md) and [asset inventory](reference/assets/README.md) document content sources and credits.

## Offline follow-up

Local storage preserves progress, while opening or reloading pages still depends on the network. A later offline increment could cache a versioned app shell and the visited Name pages, including their navigation responses and artwork. Offline audio would need a separate download and storage policy for the attributed recordings. Test a cold offline launch, returning to saved pages, reconnecting after a deployment, and retaining progress across cache updates before offering offline use.
