import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { isValidNameSlugSegment } from "@/data/names/catalog";
import { isLocale } from "@/i18n/locales";
import { routing } from "@/i18n/routing";

const handleLocale = createMiddleware({ ...routing, alternateLinks: false });

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const first = pathname.split("/")[1];
  const prefix = isLocale(first) ? `/${first}` : "";
  const path = pathname.slice(prefix.length).replace(/\/$/, "") || "/";
  const name = /^\/names\/([^/]+)$/.exec(path);
  const unknown = !name && !["/", "/names", "/study", "/bookmarks", "/settings"].includes(path);
  if (unknown && !prefix) return NextResponse.next();

  // Keep the locale layout and send 404 before the static shell can stream.
  if (unknown || (name && !isValidNameSlugSegment(name[1]))) {
    const missing = path === "/404"
      ? NextResponse.next()
      : NextResponse.rewrite(new URL(`${prefix}/404`, request.url), { status: 404 });
    missing.headers.set("Cache-Control", "private, no-store");
    return missing;
  }

  const response = handleLocale(request);
  if (path === "/settings") {
    const home = new URL(response.headers.get("location") ?? request.url, request.url);
    home.pathname = home.pathname.replace(/\/settings\/?$/, "");
    home.hash = "settings";
    const redirect = NextResponse.redirect(home);
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }
  return response;
}

export const config = {
  // Include nested and dotted missing paths under a locale.
  matcher: [
    "/",
    "/:locale([a-z]{2})/:path*",
    "/:page(names|study|bookmarks|settings)",
    "/names/:slug",
  ],
};
