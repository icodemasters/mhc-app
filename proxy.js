import { NextResponse } from "next/server";
import { clerkMiddleware } from "@clerk/nextjs/server";

import { locales, defaultLocale } from "@/lib/i18n";

// Proxy нь зөвхөн хоёр үүрэгтэй:
//   1. Clerk тохируулагдсан үед auth context-ийг хангах (clerkMiddleware) —
//      ингэснээр хуудас, server action дотор currentUser()/auth() ажиллана.
//   2. Хэлний угтваргүй замыг үндсэн хэл рүү redirect хийх.
//
// Админы хамгаалалт энд БИШ: /admin-ийн хуудас бүр болон server action бүр
// өөрөө isAdminAuthenticated()-аар шалгана (lib/admin-auth.js). Clerk-ийн
// зөвлөмжийн дагуу (createRouteMatcher deprecated) замын тааруулалтад
// тулгуурласан хамгаалалт ашиглахгүй.
const hasClerk = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY
);

function isAdminPath(pathname) {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

function localeRedirect(request) {
  const { pathname } = request.nextUrl;

  // /admin хэлгүй route — redirect хийхгүй.
  if (isAdminPath(pathname)) return;

  const hasLocale = locales.some(
    (locale) =>
      pathname === `/${locale}` || pathname.startsWith(`/${locale}/`)
  );

  if (hasLocale) return;

  // Always open in the default locale (Mongolian) regardless of the
  // browser's Accept-Language header. Visitors can switch with the
  // language toggle in the header.
  request.nextUrl.pathname = `/${defaultLocale}${
    pathname === "/" ? "" : pathname
  }`;
  return NextResponse.redirect(request.nextUrl);
}

export default hasClerk
  ? clerkMiddleware((auth, request) => localeRedirect(request))
  : localeRedirect;

export const config = {
  // receipt нь locale-гүй нээлттэй route тул locale redirect-ээс чөлөөлнө.
  // admin matcher-т орсон — Clerk-ийн auth context-д шаардлагатай.
  // Налуу зураастай тул зөвхөн /api/..., /receipt/... зэрэг замыг чөлөөлнө
  // (/receipts, /apiary гэх мэт ижил үгээр эхэлсэн замыг биш).
  matcher: ["/((?!_next/|api/|receipt/|favicon.ico|.*\\..*).*)"],
};
