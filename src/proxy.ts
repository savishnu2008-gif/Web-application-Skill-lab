import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  getRoleHomePath,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "./lib/auth";
import type { UserRole } from "./lib/types";

const PORTAL_ROLE_MAP: Record<string, UserRole> = {
  "/student": "STUDENT",
  "/warden": "WARDEN",
  "/parent": "PARENT",
  "/security": "SECURITY",
};

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  // Check if path belongs to a protected role portal
  const matchedPrefix = Object.keys(PORTAL_ROLE_MAP).find(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (matchedPrefix) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const requiredRole = PORTAL_ROLE_MAP[matchedPrefix];
    if (session.role !== requiredRole) {
      return NextResponse.redirect(
        new URL(getRoleHomePath(session.role), request.url)
      );
    }

    return NextResponse.next();
  }

  // Redirect authenticated users away from /login or / to their portal
  if (pathname === "/login" || pathname === "/") {
    if (session) {
      return NextResponse.redirect(
        new URL(getRoleHomePath(session.role), request.url)
      );
    }
    if (pathname === "/") {
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.png$|.*\\.svg$).*)",
  ],
};
