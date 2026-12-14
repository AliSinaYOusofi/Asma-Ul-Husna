import { NextResponse, type NextRequest } from "next/server";
import { getNameBySlug } from "@/data/names/catalog";

export function proxy(request: NextRequest) {
  const segment = request.nextUrl.pathname.slice("/names/".length).replace(/\/$/, "");
  let slug: string;

  try {
    slug = decodeURIComponent(segment);
  } catch {
    return NextResponse.rewrite(new URL("/404", request.url), { status: 404 });
  }

  // Resolve missing Names before the dynamic route can stream an HTTP 200.
  if (!getNameBySlug(slug)) {
    return NextResponse.rewrite(new URL("/404", request.url), { status: 404 });
  }

  return NextResponse.next();
}

export const config = { matcher: "/names/:slug" };
