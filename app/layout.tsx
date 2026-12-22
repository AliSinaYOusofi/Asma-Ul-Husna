import type { Metadata, Viewport } from "next";
import { InitialColorMode } from "@/features/appearance/InitialColorMode";
import { EnvironmentLayout } from "@/features/environments/EnvironmentLayout";
import { SiteHeader } from "./SiteHeader";
import { siteDescription } from "@/lib/site-metadata";
import { StoreProvider } from "@/stores/StoreProvider";
import "@fontsource-variable/cormorant-garamond/wght.css";
import "@fontsource-variable/inter/wght.css";
import "@fontsource/amiri/arabic-400.css";
import "./globals.css";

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
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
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
