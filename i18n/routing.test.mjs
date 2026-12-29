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
    assert.doesNotMatch(error, /<meta property="og:|<link rel="canonical"/, path);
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
    await t.test(`${locale} serves reader artwork, font preloads and credits before hydration`, async () => {
      const home = await get("");
      assert.equal(home.status, 200);
      const page = await home.text();
      const artwork = page.match(/<img\b[^>]*src="\/assets\/names\/[^>]+>/)?.[0];
      assert.ok(artwork, "Missing initial Name artwork");
      assert.match(artwork, /data-active="true"/);
      assert.match(artwork, /fetchpriority="high"/i);
      const preloads = home.headers.get("link") ?? "";
      assert.ok(/as="?font\b/i.test(preloads) || /<link [^>]*as="font"/.test(page), "Missing font preload");
      assert.ok(page.includes("<dl><dt>") && page.includes("/assets/environments/milky-way/stars.txt"));
    });
    await t.test(`${locale} public metadata follows the route despite a different locale cookie`, async () => {
      for (const path of ["", "/names", `/names/${names[0].slug}`]) {
        const page = path === "/names" ? html : await (await get(path + "?ref=test")).text();
        const head = page.split("</head>")[0];
        assert.ok(head.includes(`<html lang="${locale}" dir="${languageOptions[locale].dir}"`));
        const tags = [...head.matchAll(/<meta property="og:locale(:alternate)?" content="([^"]+)"/g)];
        assert.equal(tags.length, locales.length, path);
        for (const code of locales) {
          const tag = tags.find(([, , value]) => value.startsWith(code + "_"));
          assert.match(tag?.[2], /^[a-z]{2}_[A-Z]{2}$/, path);
          assert.equal(tag[1], code === locale ? undefined : ":alternate", path);
        }
        const canonical = head.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
        if (canonical) {
          const { origin } = new URL(canonical);
          assert.equal(canonical, `${origin}/${locale}${path}`);
          assert.ok(head.includes(`property="og:url" content="${canonical}"`));
          for (const code of locales) {
            assert.ok(head.includes(`hrefLang="${code}" href="${origin}/${code}${path}"`));
          }
        }
      }
    });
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
