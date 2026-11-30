import { describe, expect, it } from "vitest";
import type { OrganizationSummary } from "./organizations";
import {
  oauthErrorPath,
  oauthStartPath,
  pickRemixOrganization,
  readAuthNext,
  remixEntryHref,
  withAuthNext,
} from "./remix";

const PROJECT_ID = "697f70da6ea6d9255d26f1e0";

describe("remixEntryHref", () => {
  it("opens the remix route directly with a session", () => {
    expect(remixEntryHref(PROJECT_ID, "signed-in")).toBe(
      `/app/remix/${PROJECT_ID}`,
    );
  });

  it("sends a visitor without session to signup and back to the remix", () => {
    expect(remixEntryHref(PROJECT_ID, "signed-out")).toBe(
      `/signup?next=%2Fapp%2Fremix%2F${PROJECT_ID}`,
    );
  });
});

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
    expect(oauthErrorPath("denied", `/app/remix/${PROJECT_ID}`)).toBe(
      `/login?oauthError=denied&next=%2Fapp%2Fremix%2F${PROJECT_ID}`,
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

describe("pickRemixOrganization", () => {
  const owned: OrganizationSummary = { _id: "a", name: "Mine", role: "owner" };
  const viewer: OrganizationSummary = {
    _id: "b",
    name: "Read only",
    role: "viewer",
  };
  const editor: OrganizationSummary = {
    _id: "c",
    name: "Team",
    role: "editor",
  };

  it("prefers the last organization when the user can create projects there", () => {
    expect(pickRemixOrganization([owned, editor], "c")).toBe(editor);
  });

  it("skips a last organization where the user only views", () => {
    expect(pickRemixOrganization([viewer, owned], "b")).toBe(owned);
  });

  it("returns null when no organization accepts new projects", () => {
    expect(pickRemixOrganization([viewer], null)).toBeNull();
    expect(pickRemixOrganization([], null)).toBeNull();
  });
});
