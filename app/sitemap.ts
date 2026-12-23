import type { MetadataRoute } from "next";
import { names } from "@/data/names/catalog";
import { locales } from "@/i18n/locales";
import { getPathname } from "@/i18n/navigation";
import { siteOrigin } from "@/lib/site-metadata";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!siteOrigin) return [];

  const paths = ["/", "/names", ...names.map(({ slug }) => `/names/${slug}`)];
  return locales.flatMap(locale => paths.map(href => ({ url: new URL(getPathname({ locale, href }), siteOrigin).href })));
}
