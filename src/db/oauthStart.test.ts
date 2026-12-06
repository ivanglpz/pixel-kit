import type * as oauthDomain from "@/domain/oauth";
import type { NextApiRequest, NextApiResponse } from "next";
import { afterEach, describe, expect, it, vi } from "vitest";
import { startOAuthHandler } from "./oauthStart";

vi.mock("@/config/services", () => ({ readServiceEnv: () => ({}) }));
vi.mock("@/config/env", () => ({ jwtSecret: () => "test-secret" }));
vi.mock("@/domain/oauth", async (importOriginal) => ({
  ...(await importOriginal<typeof oauthDomain>()),
  readOAuthConfig: () => ({ clientId: "id", clientSecret: "secret" }),
}));

function run(next: string | undefined) {
  const res = { setHeader: vi.fn(), redirect: vi.fn() };
  startOAuthHandler("google")(
    {
      method: "GET",
      headers: { host: "pixel-kit.test" },
      query: { next },
    } as unknown as NextApiRequest,
    res as unknown as NextApiResponse,
  );
}

describe("startOAuthHandler logging", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("logs that next was read and stored", () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);

    run("/oauth/authorize?client_id=c1");

    expect(JSON.parse(String(info.mock.calls[0]?.[0]))).toEqual({
      scope: "oauth",
      step: "login-start",
      provider: "google",
      nextStored: true,
    });
  });

  it("logs that no next was stored when it is unsafe", () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);

    run("https://evil.test");

    expect(JSON.parse(String(info.mock.calls[0]?.[0]))).toEqual({
      scope: "oauth",
      step: "login-start",
      provider: "google",
      nextStored: false,
    });
  });
});
