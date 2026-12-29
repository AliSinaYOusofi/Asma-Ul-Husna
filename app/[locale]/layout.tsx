import { notFound } from "next/navigation";
import { isLocale, locales } from "@/i18n/locales";
import { SiteDocument } from "../SiteDocument";

export { metadata, viewport } from "../SiteDocument";

// Fail the build if a localized page starts requiring request-time rendering.
export const ensureStatic = "navigation";

// Reject unknown locales before the static shell can stream an HTTP 200.
export const unstable_paramMatching = { locale: "not-found" };

export function generateStaticParams() {
  return locales.map(locale => ({ locale }));
}

export default async function RootLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <SiteDocument locale={locale}>{children}</SiteDocument>;
}
