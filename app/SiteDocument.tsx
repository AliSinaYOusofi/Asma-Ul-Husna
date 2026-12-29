import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { NextIntlClientProvider } from "next-intl";
import { InitialColorMode } from "@/features/appearance/InitialColorMode";
import { EnvironmentLayout } from "@/features/environments/EnvironmentLayout";
import { SiteHeader } from "./SiteHeader";
import { languageOptions, type Locale } from "@/i18n/locales";
import { StoreProvider } from "@/stores/StoreProvider";
import "./globals.css";

// Preload the installed fonts without a build-time dependency on Google.
// Keep the size-adjusted system fallbacks after the Arabic and extended Latin faces.
const display = localFont({
  src: "../node_modules/@fontsource-variable/cormorant-garamond/files/cormorant-garamond-latin-wght-normal.woff2",
  variable: "--font-display", weight: "300 700", adjustFontFallback: false,
});
const displayExt = localFont({
  src: "../node_modules/@fontsource-variable/cormorant-garamond/files/cormorant-garamond-latin-ext-wght-normal.woff2",
  variable: "--font-display-ext", weight: "300 700", adjustFontFallback: "Times New Roman",
});
const ui = localFont({
  src: "../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--font-ui", weight: "100 900", adjustFontFallback: false,
});
const uiExt = localFont({
  src: "../node_modules/@fontsource-variable/inter/files/inter-latin-ext-wght-normal.woff2",
  variable: "--font-ui-ext", weight: "100 900",
});
const amiri = localFont({
  src: [
    { path: "../node_modules/@fontsource/amiri/files/amiri-arabic-400-normal.woff2", weight: "400" },
    { path: "../node_modules/@fontsource/amiri/files/amiri-arabic-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-amiri", adjustFontFallback: false,
});
const fonts = [display, displayExt, ui, uiExt, amiri].map(font => font.variable).join(" ");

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
    <html lang={locale} dir={languageOptions[locale].dir} className={`${fonts} h-full antialiased`} suppressHydrationWarning>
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
