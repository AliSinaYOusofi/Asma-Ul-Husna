import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getNameBySlug, names } from "@/data/names/catalog";
import { NamePage } from "@/features/names/NamePage";
import { getNamePath, getNameReading, type NameRouteParams, type NameRouteProps } from "@/features/names/name-route";
import { isLocale } from "@/i18n/locales";
import { publicMetadata } from "@/lib/site-metadata";

export function generateStaticParams(): Pick<NameRouteParams, "slug">[] {
  return names.map(({ slug }) => ({ slug }));
}

function resolveNameRoute({ locale, slug }: NameRouteParams) {
  if (!isLocale(locale)) return;
  const name = getNameBySlug(slug);
  if (name) return { locale, name };
}

export async function generateMetadata({ params }: NameRouteProps): Promise<Metadata> {
  const route = resolveNameRoute(await params);
  if (!route) {
    const t = await getTranslations("NotFound");
    return { title: t("name"), robots: { index: false } };
  }

  const { locale, name } = route;
  const meaning = getNameReading(name, locale).meaning?.text;
  const t = await getTranslations("Metadata");
  const description = t(meaning ? "nameWithMeaning" : "name", { name: name.transliteration, arabic: name.arabic, meaning: meaning ?? "" });

  const path = getNamePath(locale, name.slug);
  return publicMetadata(path, name.transliteration, description);
}

export default async function IndividualNamePage({ params }: NameRouteProps) {
  const route = resolveNameRoute(await params);
  if (!route) notFound();

  return <NamePage name={route.name} />;
}
