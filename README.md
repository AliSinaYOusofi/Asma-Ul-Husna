# Asma ul Husna

A free website for the 99 Names of Allah, with Arabic calligraphy, English meanings, pronunciation, bookmarks, and spaced review.

## Run locally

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
