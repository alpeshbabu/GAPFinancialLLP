import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Optimistic gate for /admin/** and /api/admin/** (03 §4). Next.js 16 renamed middleware.ts → proxy.ts.
 * This only checks for a session cookie; every admin page and handler re-validates the session
 * against the database (getAdminSession / withAdmin).
 */
const PUBLIC_ADMIN_PATHS = new Set(["/admin/sign-in", "/admin/forgot-password", "/admin/reset-password"]);

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC_ADMIN_PATHS.has(pathname)) return NextResponse.next();
  if (getSessionCookie(request)) return NextResponse.next();

  if (pathname.startsWith("/api/admin")) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required." } }, { status: 401 });
  }
  const url = request.nextUrl.clone();
  url.pathname = "/admin/sign-in";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"],
};
