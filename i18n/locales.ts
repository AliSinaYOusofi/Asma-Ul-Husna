export const locales = ["en", "tr", "ar", "bs"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale = "en" satisfies Locale;

export function isLocale(value: unknown): value is Locale {
  return locales.some(locale => locale === value);
}

export function resolveLocale(value: unknown): Locale {
  return isLocale(value) ? value : defaultLocale;
}

export const languageOptions = {
  en: { label: "English", dir: "ltr" },
  tr: { label: "Türkçe", dir: "ltr" },
  ar: { label: "العربية", dir: "rtl" },
  bs: { label: "Bosanski", dir: "ltr" },
} as const satisfies Record<Locale, { label: string; dir: "ltr" | "rtl" }>;

export function getTextAttributes(locale: Locale) {
  return { lang: locale, dir: languageOptions[locale].dir };
}
