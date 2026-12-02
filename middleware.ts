import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

/**
 * Garde l'espace d'administration. Les fiches publiques `/e/...`, la vCard
 * et les ressources statiques ne sont volontairement pas filtrées : un
 * contact externe doit pouvoir scanner un QR code sans compte.
 */
export async function middleware(request: NextRequest) {
  const isAuthenticated = await verifySessionToken(
    request.cookies.get(SESSION_COOKIE)?.value,
  );

  if (isAuthenticated) return NextResponse.next();

  const loginUrl = new URL("/login", request.url);
  const { pathname, search } = request.nextUrl;

  if (pathname !== "/admin") {
    loginUrl.searchParams.set("from", `${pathname}${search}`);
  }

  const response = NextResponse.redirect(loginUrl);
  // Une redirection vers la connexion ne doit jamais être mise en cache.
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
