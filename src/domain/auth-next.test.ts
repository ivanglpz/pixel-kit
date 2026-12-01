import { describe, expect, it } from "vitest";
import {
  oauthErrorPath,
  oauthStartPath,
  readAuthNext,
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

  it("ignores values that are not text", () => {
    expect(readAuthNext(undefined)).toBeNull();
    expect(readAuthNext(42)).toBeNull();
  });
});
