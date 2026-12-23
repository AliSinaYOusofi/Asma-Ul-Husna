import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import next from "next";
import { names } from "../data/names/catalog.ts";
import { defaultLocale, languageOptions, locales } from "./locales.ts";

// Run after npm run build so these assertions cover the production cache and proxy.
test("locale persistence, localized links and 404 isolation", async (t) => {
  const hostname = "127.0.0.1";
  const server = createServer().listen(0, hostname);
  await once(server, "listening");
  const { port } = server.address();
  const app = next({ dev: false, hostname, port });
  t.after(async () => {
    server.close();
    server.closeAllConnections();
    await app.close();
  });
  await app.prepare();
  server.on("request", app.getRequestHandler());

  async function expectLocale(cookie, browserLanguage, expected) {
    const response = await fetch(`http://${hostname}:${port}/names`, {
      headers: { cookie, "accept-language": browserLanguage }, redirect: "manual",
    });
    assert.equal(response.status, 307);
    const target = new URL(response.headers.get("location"), response.url);
    assert.equal(target.href, `http://${hostname}:${port}/${expected}/names`);
  }

  await t.test("missing or invalid locale cookies defer to browser language, then English", async () => {
    for (const cookie of ["", "NEXT_LOCALE=", "NEXT_LOCALE=xx", "NEXT_LOCALE=__proto__", "NEXT_LOCALE=%ZZ"]) {
      await expectLocale(cookie, "tr-TR", "tr");
      await expectLocale(cookie, "fr-FR", "en");
    }
  });

  async function assertNotFound(response, locale) {
    const path = response.url;
    assert.equal(response.status, 404, path);
    const error = await response.text();
    assert.ok(error.includes(`<html lang="${locale}" dir="${languageOptions[locale].dir}"`), path);
    assert.match(error, /<meta name="robots" content="noindex/, path);
    assert.ok(!error.includes('<meta name="description"'), path);
    const main = error.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
    assert.ok(main?.includes(`href="/${locale}/names"`), path);
    const heading = main.match(/<h1\b[^>]*>([^<]+)<\/h1>/)?.[1];
    assert.ok(heading && error.includes(`<title>${heading}`), path);
  }

  await t.test("global 404s use the default locale even with a stale language cookie", async () => {
    for (const path of ["/404", "/zz/names", "/unknown/deep/path", "/names/not-a-name"]) {
      const response = await fetch(`http://${hostname}:${port}${path}`, {
        headers: { cookie: "NEXT_LOCALE=ar" }, redirect: "manual",
      });
      await assertNotFound(response, defaultLocale);
    }
  });

  for (const locale of locales) {
    const other = locales.find(value => value !== locale);
    const get = path => fetch(`http://${hostname}:${port}/${locale}${path}`, {
      headers: { cookie: `NEXT_LOCALE=${other}` }, redirect: "manual",
    });
    const directory = await get("/names");
    assert.equal(directory.status, 200);
    await t.test(`explicit ${locale} replaces a stale cookie and persists on a later visit`, async () => {
      const saved = directory.headers.getSetCookie().find(value => value.startsWith("NEXT_LOCALE="));
      assert.equal(saved?.split(";")[0], `NEXT_LOCALE=${locale}`);
      assert.match(saved, /Max-Age=31536000/i);
      assert.match(saved, /; Path=\/(?:;|$)/i);
      await expectLocale(saved.split(";")[0], other, locale);
    });
    assert.match(directory.headers.get("cache-control"), /s-maxage=[1-9]/);
    const html = await directory.text();
    const links = new Set(Array.from(html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g), match => match[1]));
    for (const path of ["", "/names", "/study", "/bookmarks", ...names.map(n => `/names/${n.slug}`)]) {
      assert.ok(links.has(`/${locale}${path}`), `Missing /${locale}${path}`);
    }
    for (const path of ["/404", "/missing/deep", "/names/not-a-name", "/names/bad.slug", "/names/%ZZ"]) {
      const response = await get(path);
      assert.match(response.headers.get("cache-control"), /no-store/, path);
      await assertNotFound(response, locale);
    }
  }
});
