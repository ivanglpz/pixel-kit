import { describe, expect, it } from "vitest";
import {
  buildAuthorizeUrl,
  decideOAuthAccount,
  enabledOAuthProviders,
  encodeAuthEvent,
  isValidOAuthState,
  parseAuthEvent,
  pickGithubEmail,
  requestOrigin,
  toGithubIdentity,
  toGoogleIdentity,
  toOAuthErrorCode,
} from "./oauth";

const STATE = "a".repeat(43);

describe("isValidOAuthState", () => {
  it("accepts the state stored in the cookie", () => {
    expect(isValidOAuthState(STATE, STATE)).toBe(true);
  });

  it("rejects a missing cookie, a missing query or a different state", () => {
    expect(isValidOAuthState(undefined, STATE)).toBe(false);
    expect(isValidOAuthState(STATE, undefined)).toBe(false);
    expect(isValidOAuthState(STATE, ["x"])).toBe(false);
    expect(isValidOAuthState(STATE, `${"a".repeat(42)}b`)).toBe(false);
    expect(isValidOAuthState(STATE, "a")).toBe(false);
  });

  it("rejects a short state even when both sides match", () => {
    expect(isValidOAuthState("", "")).toBe(false);
    expect(isValidOAuthState("abc", "abc")).toBe(false);
  });
});

describe("enabledOAuthProviders", () => {
  it("lists only providers with both client id and secret", () => {
    expect(
      enabledOAuthProviders({
        GOOGLE_CLIENT_ID: "id",
        GOOGLE_CLIENT_SECRET: "secret",
        GITHUB_CLIENT_ID: "id",
        GITHUB_CLIENT_SECRET: "  ",
      }),
    ).toEqual(["google"]);
    expect(enabledOAuthProviders({})).toEqual([]);
  });
});

describe("buildAuthorizeUrl", () => {
  it("asks GitHub for the minimal scopes with an explicit redirect_uri", () => {
    const url = new URL(
      buildAuthorizeUrl("github", {
        clientId: "client",
        redirectUri: "http://localhost:3000/api/auth/github/callback",
        state: STATE,
      }),
    );
    expect(url.origin + url.pathname).toBe(
      "https://github.com/login/oauth/authorize",
    );
    expect(url.searchParams.get("scope")).toBe("read:user user:email");
    expect(url.searchParams.get("redirect_uri")).toBe(
      "http://localhost:3000/api/auth/github/callback",
    );
    expect(url.searchParams.get("state")).toBe(STATE);
  });

  it("asks Google for openid email profile with a code response", () => {
    const url = new URL(
      buildAuthorizeUrl("google", {
        clientId: "client",
        redirectUri: "https://pixel-kit.vercel.app/api/auth/google/callback",
        state: STATE,
      }),
    );
    expect(url.searchParams.get("scope")).toBe("openid email profile");
    expect(url.searchParams.get("response_type")).toBe("code");
  });
});

describe("requestOrigin", () => {
  it("uses http for localhost and https elsewhere", () => {
    expect(requestOrigin({ host: "localhost:3000" })).toBe(
      "http://localhost:3000",
    );
    expect(requestOrigin({ host: "pixel-kit.vercel.app" })).toBe(
      "https://pixel-kit.vercel.app",
    );
  });

  it("prefers the forwarded host and protocol from the proxy", () => {
    expect(
      requestOrigin({
        host: "internal:8080",
        "x-forwarded-host": "pixel-kit.example.com",
        "x-forwarded-proto": "https,http",
      }),
    ).toBe("https://pixel-kit.example.com");
  });

  it("returns null without a host", () => {
    expect(requestOrigin({})).toBeNull();
  });
});

describe("pickGithubEmail", () => {
  it("picks the primary verified email", () => {
    expect(
      pickGithubEmail([
        { email: "old@example.com", primary: false, verified: true },
        { email: "ada@example.com", primary: true, verified: true },
      ]),
    ).toBe("ada@example.com");
  });

  it("returns null when the primary email is not verified", () => {
    expect(
      pickGithubEmail([
        { email: "ada@example.com", primary: true, verified: false },
        { email: "other@example.com", primary: false, verified: true },
      ]),
    ).toBeNull();
    expect(pickGithubEmail({ message: "Bad credentials" })).toBeNull();
  });
});

describe("toGoogleIdentity", () => {
  it("maps a verified Google profile with a lowercase email", () => {
    expect(
      toGoogleIdentity({
        sub: "123",
        email: "Ada@Example.com",
        email_verified: true,
        name: "Ada Lovelace",
        picture: "https://lh3.googleusercontent.com/a",
      }),
    ).toEqual({
      provider: "google",
      providerUserId: "123",
      email: "ada@example.com",
      fullName: "Ada Lovelace",
      photoUrl: "https://lh3.googleusercontent.com/a",
    });
  });

  it("rejects an unverified email", () => {
    expect(
      toGoogleIdentity({
        sub: "123",
        email: "a@example.com",
        email_verified: false,
      }),
    ).toBeNull();
  });

  it("falls back to the email name when the profile has no name", () => {
    expect(
      toGoogleIdentity({
        sub: "1",
        email: "ada@example.com",
        email_verified: true,
      })?.fullName,
    ).toBe("ada");
  });
});

describe("toGithubIdentity", () => {
  it("uses the numeric id, the name or login and the verified email", () => {
    expect(
      toGithubIdentity(
        { id: 42, login: "ada", name: null, avatar_url: "https://a/1" },
        "Ada@Example.com",
      ),
    ).toEqual({
      provider: "github",
      providerUserId: "42",
      email: "ada@example.com",
      fullName: "ada",
      photoUrl: "https://a/1",
    });
  });

  it("rejects a user without a verified email", () => {
    expect(toGithubIdentity({ id: 42, login: "ada" }, null)).toBeNull();
  });
});

describe("decideOAuthAccount", () => {
  const match = (
    userId: string,
    connectedProviders: readonly ("google" | "github")[],
  ) => ({ userId, connectedProviders });

  it("links an existing account without identities and touches nothing else", () => {
    expect(decideOAuthAccount("google", null, match("by-email", []))).toEqual({
      kind: "link",
      userId: "by-email",
    });
  });

  it("does not link when that account already has another identity of the same provider", () => {
    expect(
      decideOAuthAccount("github", null, match("by-email", ["github"])),
    ).toEqual({ kind: "conflict" });
    expect(
      decideOAuthAccount("github", null, match("by-email", ["google"])),
    ).toEqual({ kind: "link", userId: "by-email" });
  });

  it("prefers the linked identity over the email and creates when nobody matches", () => {
    expect(
      decideOAuthAccount(
        "google",
        match("linked", ["google"]),
        match("other", []),
      ),
    ).toEqual({ kind: "login", userId: "linked" });
    expect(decideOAuthAccount("google", null, null)).toEqual({
      kind: "create",
    });
  });
});

describe("auth event cookie", () => {
  it("round-trips the event and method", () => {
    const event = { event: "signed_up", method: "github" } as const;
    expect(parseAuthEvent(encodeAuthEvent(event))).toEqual(event);
  });

  it("ignores unknown values", () => {
    expect(parseAuthEvent("deleted.google")).toBeNull();
    expect(parseAuthEvent("logged_in.facebook")).toBeNull();
    expect(parseAuthEvent("logged_in.password")).toBeNull();
    expect(parseAuthEvent(undefined)).toBeNull();
  });
});

describe("toOAuthErrorCode", () => {
  it("keeps only known error codes", () => {
    expect(toOAuthErrorCode("denied")).toBe("denied");
    expect(toOAuthErrorCode("<script>")).toBeNull();
    expect(toOAuthErrorCode(["denied"])).toBeNull();
  });
});
