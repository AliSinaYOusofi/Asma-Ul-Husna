import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { locales } from "@/i18n/locales";
import { getPathname } from "@/i18n/navigation";

const siteName = "Asma ul Husna";

// Open Graph uses language_TERRITORY. Keep the routes and hreflang language-only.
function openGraphLocale(locale: string) {
  const { language, region } = new Intl.Locale(locale).maximize();
  return region ? `${language}_${region}` : undefined;
}

function getSiteOrigin(): string | undefined {
  const configuredUrl = process.env.SITE_URL;
  if (!configuredUrl) return undefined;

  try {
    const url = new URL(configuredUrl);
    if (url.protocol === "https:" || url.protocol === "http:") return url.origin;
  } catch {
    // Leave absolute metadata unset until a valid site origin is configured.
  }
}

export const siteOrigin = getSiteOrigin();

export async function publicMetadata(path: string, title?: string, description?: string): Promise<Metadata> {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Metadata")]);
  description ??= t("description");
  const socialTitle = title ? `${title} · ${siteName}` : siteName;
  const href = path.startsWith(`/${locale}/`) ? path.slice(locale.length + 1) : path;
  const languages = siteOrigin && Object.fromEntries(locales.map(locale =>
    [locale, new URL(getPathname({ locale, href }), siteOrigin).href]));
  const url = languages ? languages[locale] : undefined;
  const image = siteOrigin ? new URL("/social-card.png", siteOrigin).href : undefined;

  return {
    ...(title && { title }),
    description,
    ...(languages && { alternates: { canonical: url, languages } }),
    openGraph: {
      type: "website",
      siteName,
      locale: openGraphLocale(locale),
      alternateLocale: locales.filter(other => other !== locale).map(openGraphLocale)
        .filter((value): value is string => !!value),
      title: socialTitle,
      description,
      url,
      ...(image && { images: [{ url: image, width: 1200, height: 630, alt: t("imageAlt") }] }),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: socialTitle,
      description,
      ...(image && { images: [{ url: image, alt: t("imageAlt") }] }),
    },
  };
}
