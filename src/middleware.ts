import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  CUSTOMER_SESSION_COOKIE,
  verifyAdminCookieEdge,
  verifyCustomerCookieEdge,
} from "@/lib/auth/edge-session";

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
];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix),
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

  // Dedicated Admin CMS guard separated completely from SaaS customer cookie
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const adminToken = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
    const isAdminAuthed = await verifyAdminCookieEdge(adminToken);

    if (!isAdminAuthed) {
      const loginUrl = new URL("/admin/login", request.url);
      const nextPath = `${pathname}${search}`;
      if (nextPath && nextPath !== "/admin" && nextPath !== "/admin/dashboards") {
        loginUrl.searchParams.set("next", nextPath);
      }
      return NextResponse.redirect(loginUrl);
    }

    if (pathname === "/admin") {
      return NextResponse.redirect(new URL("/admin/dashboards", request.url));
    }

    return NextResponse.next();
  }

  const token = request.cookies.get(CUSTOMER_SESSION_COOKIE)?.value;
  const isAuthed = await verifyCustomerCookieEdge(token);

  if (!isAuthed) {
    const loginUrl = new URL("/customer/login", request.url);
    const nextPath = `${pathname}${search}`;
    if (nextPath && nextPath !== "/") {
      loginUrl.searchParams.set("next", nextPath);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|icon\\.svg|robots\\.txt|sitemap\\.xml).*)",
  ],
};
