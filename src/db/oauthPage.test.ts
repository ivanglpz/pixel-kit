import { describe, expect, it, vi } from "vitest";
import { resolveAuthorizePage } from "./oauthPage";

vi.mock("./mcpOAuth", () => ({ loadAuthorizeContext: vi.fn() }));
vi.mock("./middleware/auth", () => ({
  readSessionUserIdFromCookies: vi.fn(() => null),
}));

const headers = { host: "pixel-kit.test" };

function signedOut(resolvedUrl: string, locale?: string) {
  return resolveAuthorizePage({
    cookies: {},
    headers,
    query: {},
    resolvedUrl,
    locale,
  });
}

describe("resolveAuthorizePage signed out", () => {
  it("sends login back to consent when the url has raw colons and slashes", async () => {
    const result = await signedOut(
      "/oauth/authorize?client_id=c1&scope=mcp:read%20mcp:edit&resource=https://pixel-kit.vercel.app/api/mcp",
    );

    expect(result).toEqual({
      redirect: {
        destination:
          "/login?next=%2Foauth%2Fauthorize%3Fclient_id%3Dc1%26scope%3Dmcp%253Aread%2Bmcp%253Aedit%26resource%3Dhttps%253A%252F%252Fpixel-kit.vercel.app%252Fapi%252Fmcp",
        permanent: false,
      },
    });
  });

  it("prefixes the locale and sends a plain login when next is unsafe", async () => {
    const result = await signedOut("/oauth/authorize", "es");

    expect(result).toEqual({
      redirect: { destination: "/es/login", permanent: false },
    });
  });
});
