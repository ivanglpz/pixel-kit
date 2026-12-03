import { jwtVerify } from "jose";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { jwtSecret } from "@/config/env";
import {
  GUEST_PATH,
  buildGuestImportHref,
  buildHomeHref,
  isGuestKeepRequest,
} from "@/config/routes";

const SESSION_COOKIE = "accessToken";
const sessionKey = (): Uint8Array => new TextEncoder().encode(jwtSecret());

const redirectTo = (request: NextRequest, pathname: string): NextResponse => {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";
  return NextResponse.redirect(url);
};

const redirectToHome = (request: NextRequest): NextResponse => {
  const response = redirectTo(request, "/");
  response.cookies.delete(SESSION_COOKIE);
  return response;
};

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const isPrivateRoute = pathname.startsWith("/app");

  if (!token) {
    return isPrivateRoute ? redirectToHome(request) : NextResponse.next();
  }

  const key = sessionKey();

  try {
    const { payload } = await jwtVerify(token, key);

    if (pathname === "/login" || pathname === "/") {
      return redirectTo(request, buildHomeHref());
    }

    if (
      pathname === GUEST_PATH &&
      !isGuestKeepRequest(request.nextUrl.searchParams)
    ) {
      return redirectTo(request, buildGuestImportHref());
    }

    const headers = new Headers(request.headers);
    headers.set("x-user-id", payload.sub as string);
    if (payload.email) {
      headers.set("x-user-email", payload.email as string);
    }

    return NextResponse.next({
      request: { headers },
    });
  } catch {
    return redirectToHome(request);
  }
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|webp|svg)).*)",
  ],
};
