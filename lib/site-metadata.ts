import type { Metadata } from "next";

const siteName = "Asma ul Husna";
export const siteDescription = "Explore the 99 Names of Allah with Arabic calligraphy, pronunciation, and sourced meanings.";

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

export function publicMetadata(path: string, title?: string, description = siteDescription): Metadata {
  const socialTitle = title ? `${title} · ${siteName}` : siteName;
  const url = siteOrigin ? new URL(path, siteOrigin).href : undefined;
  const image = siteOrigin ? new URL("/social-card.png", siteOrigin).href : undefined;

  return {
    ...(title && { title }),
    description,
    ...(url && { alternates: { canonical: url } }),
    openGraph: {
      type: "website",
      siteName,
      title: socialTitle,
      description,
      url,
      ...(image && { images: [{ url: image, width: 1200, height: 630, alt: "Asma ul Husna, the 99 Names of Allah" }] }),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: socialTitle,
      description,
      ...(image && { images: [image] }),
    },
  };
}
