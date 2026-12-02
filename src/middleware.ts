import { NextResponse, type NextRequest } from "next/server";
import {
  CUSTOMER_SESSION_COOKIE,
  verifyCustomerCookieEdge,
} from "@/lib/auth/edge-session";

const PUBLIC_PREFIXES = [
  "/customer/",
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

  // API routes return 401 JSON via their own requireCustomerSession guard
  if (pathname.startsWith("/api/")) {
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
