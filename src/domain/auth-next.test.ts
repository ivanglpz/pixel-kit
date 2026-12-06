import { describe, expect, it } from "vitest";
import {
  oauthErrorPath,
  oauthStartPath,
  readAuthNext,
  readConsentNext,
  resolvePostLoginPath,
  withAuthNext,
} from "./auth-next";

const PROJECT_ID = "65b1c2d3e4f5a6b7c8d9e0f1";

describe("withAuthNext", () => {
  it("keeps the plain auth path when there is nowhere to return", () => {
    expect(withAuthNext("/login", null)).toBe("/login");
  });
});

describe("oauthStartPath", () => {
  it("carries the return path into the provider sign-in", () => {
    expect(oauthStartPath("google", `/app/remix/${PROJECT_ID}`)).toBe(
      `/api/auth/google?next=%2Fapp%2Fremix%2F${PROJECT_ID}`,
    );
  });

  it("starts a plain sign-in when there is nowhere to return", () => {
    expect(oauthStartPath("github", null)).toBe("/api/auth/github");
  });
});

describe("oauthErrorPath", () => {
  it("keeps the return path when the provider sign-in fails", () => {
    expect(oauthErrorPath("denied", "github", `/app/remix/${PROJECT_ID}`)).toBe(
      `/login?oauthError=denied&oauthProvider=github&next=%2Fapp%2Fremix%2F${PROJECT_ID}`,
    );
  });
});

describe("readAuthNext", () => {
  it("accepts an app path, also from a repeated query param", () => {
    expect(readAuthNext(`/app/remix/${PROJECT_ID}`)).toBe(
      `/app/remix/${PROJECT_ID}`,
    );
    expect(readAuthNext([`/app/remix/${PROJECT_ID}`, "/app"])).toBe(
      `/app/remix/${PROJECT_ID}`,
    );
  });

  it.each([
    "https://evil.example/app",
    "//evil.example/app",
    "/\\evil.example",
    "/app/../login",
    "/app?x=https://evil.example",
    "/login",
    "",
  ])("rejects %j so login can't redirect off the app", (value) => {
    expect(readAuthNext(value)).toBeNull();
  });
});

describe("readAuthNext consent path", () => {
  it("accepts the consent screen with its query so login returns to it", () => {
    const consent =
      "/oauth/authorize?client_id=pkcl_abc&redirect_uri=https%3A%2F%2Fclaude.ai%2Fapi%2Fmcp%2Fauth_callback&state=a+b";
    expect(readAuthNext(consent)).toBe(consent);
  });

  it.each([
    "/oauth/authorize",
    "/oauth/authorize?x=https://evil.example",
    "/oauth/authorize?a=<script>",
    "//oauth/authorize?a=1",
  ])("rejects the unsafe consent path %j", (value) => {
    expect(readAuthNext(value)).toBeNull();
  });

  it.each(["/app/connect", "/app/welcome"])("accepts %s", (value) => {
    expect(readAuthNext(value)).toBe(value);
  });

  it("ignores values that are not text", () => {
    expect(readAuthNext(undefined)).toBeNull();
    expect(readAuthNext(42)).toBeNull();
  });
});

describe("readConsentNext", () => {
  const base = "/oauth/authorize?client_id=pkcl_abc";

  it("re-encodes a raw scope with colons so login returns to consent", () => {
    expect(readConsentNext(`${base}&scope=mcp:read%20mcp:edit`)).toBe(
      `${base}&scope=mcp%3Aread+mcp%3Aedit`,
    );
  });

  it("re-encodes a raw resource URL so login returns to consent", () => {
    expect(
      readConsentNext(`${base}&resource=https://pixel-kit.vercel.app/api/mcp`),
    ).toBe(`${base}&resource=https%3A%2F%2Fpixel-kit.vercel.app%2Fapi%2Fmcp`);
  });

  it("keeps an already encoded consent url unchanged", () => {
    const consent = `${base}&redirect_uri=https%3A%2F%2Fclaude.ai%2Fcb&state=a+b`;
    expect(readConsentNext(consent)).toBe(consent);
  });

  it("still returns the app paths", () => {
    expect(readConsentNext("/app/connect")).toBe("/app/connect");
  });

  it("keeps a raw url inside a value, never as a destination", () => {
    expect(readConsentNext("/oauth/authorize?x=https://evil.example")).toBe(
      "/oauth/authorize?x=https%3A%2F%2Fevil.example",
    );
  });

  it.each([
    "/oauth/authorize",
    "/oauth/authorize?",
    "//oauth/authorize?a=1",
    "https://evil.example/oauth/authorize?a=1",
    "/login?a=1",
    `/oauth/authorize?a=${"b".repeat(4097)}`,
  ])("rejects %j", (value) => {
    expect(readConsentNext(value)).toBeNull();
  });
});

describe("readConsentNext with a long state", () => {
  const BASE = "/oauth/authorize?client_id=pkcl_abc";

  it("keeps the full authorize url with a 757 character state", () => {
    const state = `openai_platform_oauth_relay__${"Zm9v-_".repeat(122)}`.slice(
      0,
      757,
    );
    const consent = `${BASE}&redirect_uri=https%3A%2F%2Fchatgpt.com%2Fconnector%2Foauth%2Fcb&response_type=code&code_challenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM&code_challenge_method=S256&scope=mcp%3Aread+mcp%3Aedit&resource=https%3A%2F%2Fpixel-kit.vercel.app%2Fapi%2Fmcp&state=${state}`;
    expect(state).toHaveLength(757);
    expect(readConsentNext(consent)).toBe(consent);
    expect(readAuthNext(consent)).toBe(consent);
  });

  it("keeps a long state whose base64 symbols are encoded", () => {
    const state = encodeURIComponent(
      `openai_platform_oauth_relay__${"ab+/".repeat(182)}==`,
    );
    const consent = `${BASE}&state=${state}`;
    expect(readConsentNext(consent)).toBe(consent);
  });
});

describe("resolvePostLoginPath", () => {
  it("sends a new account without a return path to connect its agent", () => {
    expect(resolvePostLoginPath("signed_up", null)).toBe("/app/connect");
  });

  it("sends an existing account without a return path to the app", () => {
    expect(resolvePostLoginPath("logged_in", null)).toBe("/app");
  });

  it.each([
    ["signed_up", "/app/connect"],
    ["logged_in", "/app/connect"],
    ["signed_up", `/app/remix/${PROJECT_ID}`],
    ["logged_in", `/app/remix/${PROJECT_ID}`],
  ] as const)("on %s keeps the return path %s", (event, next) => {
    const path = readAuthNext(next);

    expect(resolvePostLoginPath(event, path)).toBe(next);
  });
});
