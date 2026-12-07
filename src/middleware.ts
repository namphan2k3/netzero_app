import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  CUSTOMER_SESSION_COOKIE,
  verifyAdminCookieEdge,
  verifyCustomerCookieEdge,
} from "@/lib/auth/edge-session";
import {
  lookupActiveRedirectEdge,
  resolveLegacyStaticAlias,
} from "@/lib/seo-redirects-edge";

const PUBLIC_PREFIXES = [
  "/customer/",
  "/admin/login",
  "/api/health",
  "/api/auth/",
  "/api/master-data/summary",
  "/_next/",
  "/favicon.ico",
  "/icon.svg",
  "/images/",
  "/media/",
  "/robots.txt",
  "/sitemap.xml",
];

const PROTECTED_CUSTOMER_PREFIXES = [
  "/pham-vi-1",
  "/pham-vi-2",
  "/hap-thu-tu-cay-xanh",
  "/ket-qua-phat-thai",
  "/tai-khoan",
  "/tin-tuc",
];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix),
  );
}

function isProtectedCustomerPath(pathname: string): boolean {
  if (pathname === "/") return true;
  return PROTECTED_CUSTOMER_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  // API routes return 401/403 JSON via their own requireCustomerSession / requireAdminSession guard
  if (pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  // Legacy URL aliases -> 301 Permanent Redirect (before auth checks)
  const staticAliasTarget = resolveLegacyStaticAlias(pathname);
  if (staticAliasTarget) {
    return NextResponse.redirect(new URL(staticAliasTarget, request.url), 301);
  }

  // SEO Redirects from DB (`seo_redirects`) -> 301 before auth guard (except /admin/*)
  if (pathname !== "/admin" && !pathname.startsWith("/admin/")) {
    const dbRedirectTarget = await lookupActiveRedirectEdge(pathname);
    if (dbRedirectTarget) {
      return NextResponse.redirect(new URL(dbRedirectTarget, request.url), 301);
    }
  }

  // Dedicated Admin CMS guard separated completely from SaaS customer cookie
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const adminToken = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
    const isAdminAuthed = await verifyAdminCookieEdge(adminToken);

    if (!isAdminAuthed) {
      const loginUrl = new URL("/admin/login", request.url);
      const nextPath = `${pathname}${search}`;
      if (nextPath && nextPath !== "/admin" && nextPath !== "/admin/banners") {
        loginUrl.searchParams.set("next", nextPath);
      }
      return NextResponse.redirect(loginUrl, 302);
    }

    if (pathname === "/admin") {
      return NextResponse.redirect(new URL("/admin/banners", request.url), 302);
    }

    return NextResponse.next();
  }

  if (isProtectedCustomerPath(pathname)) {
    const token = request.cookies.get(CUSTOMER_SESSION_COOKIE)?.value;
    const isAuthed = await verifyCustomerCookieEdge(token);

    if (!isAuthed) {
      const loginUrl = new URL("/customer/login", request.url);
      const nextPath = `${pathname}${search}`;
      if (nextPath && nextPath !== "/") {
        loginUrl.searchParams.set("next", nextPath);
      }
      return NextResponse.redirect(loginUrl, 302);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|icon\\.svg|robots\\.txt|sitemap\\.xml).*)",
  ],
};
