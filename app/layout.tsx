import type { Metadata, Viewport } from "next";
import { Amiri, Cormorant_Garamond, Inter } from "next/font/google";
import { InitialColorMode } from "@/features/appearance/InitialColorMode";
import { EnvironmentLayout } from "@/features/environments/EnvironmentLayout";
import { SiteHeader } from "./SiteHeader";
import { siteDescription } from "@/lib/site-metadata";
import { StoreProvider } from "@/stores/StoreProvider";
import "./globals.css";

// Self-hosted at build time, preloaded, and paired with size-matched fallbacks
// so the titles and transliterations don't shift when the fonts arrive.
const display = Cormorant_Garamond({ subsets: ["latin", "latin-ext"], variable: "--font-display" });
const ui = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-ui" });
const amiri = Amiri({ weight: "400", subsets: ["arabic"], variable: "--font-amiri" });

export const metadata: Metadata = {
  title: { default: "Asma ul Husna", template: "%s · Asma ul Husna" },
  description: siteDescription,
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#adc9e1" },
    { media: "(prefers-color-scheme: dark)", color: "#06102a" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${ui.variable} ${amiri.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head><InitialColorMode /></head>
      <body className="min-h-full flex flex-col">
        <StoreProvider>
          <EnvironmentLayout>
            <SiteHeader />
            {children}
          </EnvironmentLayout>
        </StoreProvider>
      </body>
    </html>
  );
}
