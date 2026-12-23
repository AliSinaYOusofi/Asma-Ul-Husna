import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { InitialColorMode } from "@/features/appearance/InitialColorMode";
import { EnvironmentLayout } from "@/features/environments/EnvironmentLayout";
import { SiteHeader } from "./SiteHeader";
import { languageOptions, type Locale } from "@/i18n/locales";
import { StoreProvider } from "@/stores/StoreProvider";
import "@fontsource-variable/cormorant-garamond/wght.css";
import "@fontsource-variable/inter/wght.css";
import "@fontsource/amiri/arabic.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Asma ul Husna", template: "%s · Asma ul Husna" },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#adc9e1" },
    { media: "(prefers-color-scheme: dark)", color: "#06102a" },
  ],
};

export function SiteDocument({ children, locale }: { children: React.ReactNode; locale: Locale }) {
  return (
    <html lang={locale} dir={languageOptions[locale].dir} className="h-full antialiased" suppressHydrationWarning>
      <head><InitialColorMode /></head>
      <body className="min-h-full flex flex-col">
        <NextIntlClientProvider locale={locale}>
          <StoreProvider>
            <EnvironmentLayout>
              <SiteHeader />
              {children}
            </EnvironmentLayout>
          </StoreProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
