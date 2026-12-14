import type { MetadataRoute } from "next";
import { names } from "@/data/names/catalog";
import { siteOrigin } from "@/lib/site-metadata";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!siteOrigin) return [];

  return ["/", "/names", ...names.map(({ slug }) => `/names/${slug}`)].map((path) => ({
    url: new URL(path, siteOrigin).href,
  }));
}
