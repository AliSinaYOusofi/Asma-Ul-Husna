import { resolveNameTranslation, type NameRecord } from "@/data/names/catalog";
import { defaultLocale, resolveLocale } from "@/i18n/locales";
import { getPathname } from "@/i18n/navigation";

export type NameRouteProps = PageProps<"/[locale]/names/[slug]">;
export type NameRouteParams = Awaited<NameRouteProps["params"]>;

export function getNamePath(locale: string, slug: string) {
  return getPathname({ locale: resolveLocale(locale), href: `/names/${slug}` });
}

export function getNameReading(name: NameRecord, locale: NameRouteParams["locale"]) {
  return resolveNameTranslation(name, resolveLocale(locale), defaultLocale);
}
