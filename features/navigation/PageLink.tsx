"use client";

import type { ComponentProps } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { resolveLocale } from "@/i18n/locales";
import { getPathname } from "@/i18n/navigation";

type PageLinkProps = Omit<ComponentProps<typeof Link>, "href"> & { href: `/${string}` };

// Callers supply an unprefixed page path. The URL stays local to this tab.
export function PageLink({ href, ...props }: PageLinkProps) {
  const locale = resolveLocale(useParams().locale);
  const path = getPathname({ locale, href });
  return <Link {...props} href={path} transitionTypes={["navigate"]} />;
}
