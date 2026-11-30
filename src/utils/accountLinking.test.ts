import { describe, expect, it } from "vitest";
import {
  canRemoveOAuthAccount,
  decideOAuthConnect,
  encodeAccountLinkResult,
  parseAccountLinkResult,
  parseOAuthStatePayload,
  resolveCallbackIntent,
  toConnectedAccounts,
  toConnectReturnPath,
} from "./accountLinking";
import type { OAuthProvider } from "./oauth";

const NONCE = "n".repeat(43);

const match = (
  userId: string,
  connectedProviders: readonly OAuthProvider[],
) => ({
  userId,
  connectedProviders,
});

describe("decideOAuthConnect", () => {
  it("rejects an identity linked to another user and never moves it", () => {
    expect(
      decideOAuthConnect("google", match("me", []), match("other", ["google"])),
    ).toEqual({ kind: "rejected", reason: "identity-taken" });
  });

  it("accepts the same identity, rejects a second one of the provider and links otherwise without looking at the email", () => {
    expect(
      decideOAuthConnect(
        "google",
        match("me", ["google"]),
        match("me", ["google"]),
      ),
    ).toEqual({ kind: "already-connected", userId: "me" });
    expect(decideOAuthConnect("github", match("me", ["github"]), null)).toEqual(
      { kind: "rejected", reason: "provider-connected" },
    );
    expect(decideOAuthConnect("github", match("me", ["google"]), null)).toEqual(
      { kind: "link", userId: "me" },
    );
  });
});

describe("canRemoveOAuthAccount", () => {
  it("keeps the last provider and allows removing one of two", () => {
    expect(canRemoveOAuthAccount(["google"], "google")).toEqual({
      kind: "rejected",
      reason: "last-provider",
    });
    expect(canRemoveOAuthAccount(["google", "github"], "google")).toEqual({
      kind: "allowed",
    });
    expect(canRemoveOAuthAccount(["google", "google"], "google")).toEqual({
      kind: "rejected",
      reason: "last-provider",
    });
    expect(canRemoveOAuthAccount(["google"], "github")).toEqual({
      kind: "rejected",
      reason: "not-connected",
    });
  });
});

describe("resolveCallbackIntent", () => {
  const connect = {
    kind: "connect",
    userId: "me",
    returnPath: "/app/org",
  } as const;

  it("connects only when the session is the user who started it", () => {
    expect(resolveCallbackIntent(connect, "me")).toEqual(connect);
    expect(resolveCallbackIntent(connect, null)).toEqual({
      kind: "session-mismatch",
      returnPath: "/app/org",
    });
    expect(resolveCallbackIntent(connect, "other")).toEqual({
      kind: "session-mismatch",
      returnPath: "/app/org",
    });
    expect(resolveCallbackIntent({ kind: "login" }, null)).toEqual({
      kind: "login",
    });
  });
});

describe("parseOAuthStatePayload and parseAccountLinkResult", () => {
  it("accept the valid shapes and reject unknown values", () => {
    const connect = {
      nonce: NONCE,
      provider: "github",
      intent: { kind: "connect", userId: "me", returnPath: "/app" },
    };
    expect(parseOAuthStatePayload({ ...connect, iat: 1, exp: 2 })).toEqual(
      connect,
    );
    expect(
      parseOAuthStatePayload({
        nonce: NONCE,
        provider: "google",
        intent: { kind: "login" },
      }),
    ).toEqual({ nonce: NONCE, provider: "google", intent: { kind: "login" } });
    expect(
      parseOAuthStatePayload({ ...connect, intent: { kind: "steal" } }),
    ).toBeNull();
    expect(
      parseOAuthStatePayload({ ...connect, provider: "facebook" }),
    ).toBeNull();
    expect(
      parseOAuthStatePayload({
        ...connect,
        intent: { kind: "connect", returnPath: "/app" },
      }),
    ).toBeNull();
    expect(
      parseOAuthStatePayload({
        ...connect,
        intent: { kind: "connect", userId: "me" },
      }),
    ).toBeNull();
    expect(parseOAuthStatePayload({ ...connect, nonce: "short" })).toBeNull();
    expect(parseOAuthStatePayload("token")).toBeNull();
    expect(parseOAuthStatePayload(null)).toBeNull();

    const failed = {
      kind: "failed",
      provider: "google",
      reason: "identity-taken",
    } as const;
    expect(parseAccountLinkResult(encodeAccountLinkResult(failed))).toEqual(
      failed,
    );
    expect(parseAccountLinkResult("connected.github")).toEqual({
      kind: "connected",
      provider: "github",
    });
    expect(parseAccountLinkResult("removed.github")).toBeNull();
    expect(parseAccountLinkResult("connected.facebook")).toBeNull();
    expect(parseAccountLinkResult("failed.google.hacked")).toBeNull();
    expect(parseAccountLinkResult(42)).toBeNull();
  });
});

describe("toConnectReturnPath", () => {
  it("keeps app paths and sends anything else to the app home", () => {
    expect(toConnectReturnPath("/app/org-1/projects?tab=recent")).toBe(
      "/app/org-1/projects?tab=recent",
    );
    expect(toConnectReturnPath("/es/app/org-1")).toBe("/es/app/org-1");
    expect(toConnectReturnPath("//evil.com")).toBe("/app");
    expect(toConnectReturnPath("https://evil.com/app")).toBe("/app");
    expect(toConnectReturnPath("/\\evil.com")).toBe("/app");
    expect(toConnectReturnPath("/login")).toBe("/app");
    expect(toConnectReturnPath("")).toBe("/app");
    expect(toConnectReturnPath(["/app"])).toBe("/app");
  });
});

describe("toConnectedAccounts", () => {
  it("dedupes by provider, drops unknown providers and reads a missing email as null", () => {
    expect(
      toConnectedAccounts([
        { provider: "github", providerUserId: "1" },
        { provider: "google", providerUserId: "2", email: "" },
        { provider: "github", providerUserId: "3", email: "ada@example.com" },
        { provider: "facebook", providerUserId: "4", email: "a@example.com" },
      ]),
    ).toEqual([
      { provider: "google", email: null },
      { provider: "github", email: "ada@example.com" },
    ]);
    expect(toConnectedAccounts(undefined)).toEqual([]);
  });
});
