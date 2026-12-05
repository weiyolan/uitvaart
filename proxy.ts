import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, isLocale } from "./lib/i18n";

/* Locale routing. Dutch (the default) has no prefix in the URL:
   - /prive, /artist/x, /     → served (rewrite, URL unchanged) from /nl/prive, /nl/artist/x, /nl
   - /nl/prive, /nl           → 308 to /prive, / (old links and bookmarks keep working)
   - /en/…, /fr/…             → as is
   The matcher keeps /studio, /api, Next internals and files out of the proxy.
   Links are built in lib/routes.ts (langPrefix). */
export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const firstSegment = pathname.split("/")[1];
  if (firstSegment === DEFAULT_LOCALE) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(DEFAULT_LOCALE.length + 1) || "/";
    return NextResponse.redirect(url, 308);
  }
  if (isLocale(firstSegment)) {
    return NextResponse.next();
  }
  const url = request.nextUrl.clone();
  url.pathname = `/${DEFAULT_LOCALE}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!studio|api|_next|_vercel|sitemap\\.xml|robots\\.txt|favicon\\.ico|.*\\..*).*)"],
};
