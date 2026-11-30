import { jwtVerify } from "jose";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  GUEST_PATH,
  buildGuestImportHref,
  buildHomeHref,
  isGuestKeepRequest,
} from "@/utils/organizationRoutes";

const SESSION_COOKIE = "accessToken";
const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET!);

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

  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);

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
