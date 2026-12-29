import { locale as getRootLocale } from "next/root-params";
import { getRequestConfig } from "next-intl/server";
import { defaultLocale, resolveLocale } from "./locales";
import { withMessageFallback } from "./messages";

const loadMessages = {
  en: () => import("../messages/en.json"),
  tr: () => import("../messages/tr.json"),
  ar: () => import("../messages/ar.json"),
  bs: () => import("../messages/bs.json"),
};

export default getRequestConfig(async ({ locale: override }) => {
  const locale = resolveLocale(override ?? await getRootLocale());
  const english = loadMessages[defaultLocale]();
  if (locale === defaultLocale) return { locale, messages: (await english).default };

  const [fallback, translated] = await Promise.all([english, loadMessages[locale]()]);
  return { locale, messages: withMessageFallback(fallback.default, translated.default) };
});
