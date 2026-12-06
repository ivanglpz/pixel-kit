import type * as oauthDomain from "@/domain/oauth";
import type { NextApiRequest, NextApiResponse } from "next";
import { afterEach, describe, expect, it, vi } from "vitest";
import { finishOAuthHandler } from "./oauth";

vi.mock("@/config/services", () => ({ readServiceEnv: () => ({}) }));
vi.mock("@/config/env", () => ({ jwtSecret: () => "test-secret" }));
vi.mock("@/db/accountCreation", () => ({ createAccount: vi.fn() }));
vi.mock("@/db/ports/database", () => ({ getDatabase: vi.fn() }));
vi.mock("@/domain/oauth", async (importOriginal) => ({
  ...(await importOriginal<typeof oauthDomain>()),
  readOAuthConfig: () => ({ clientId: "id", clientSecret: "secret" }),
}));

describe("finishOAuthHandler logging", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("logs the failure code and whether next arrived when the state cookie is missing", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const res = { setHeader: vi.fn(), redirect: vi.fn() };
    const req = {
      method: "GET",
      headers: { host: "pixel-kit.test" },
      cookies: { oauthNext: "/oauth/authorize?client_id=c1" },
      query: {},
    };

    await finishOAuthHandler("google")(
      req as unknown as NextApiRequest,
      res as unknown as NextApiResponse,
    );

    expect(JSON.parse(String(info.mock.calls[0]?.[0]))).toEqual({
      scope: "oauth",
      step: "login-failed",
      provider: "google",
      error: "state",
      hasNext: true,
    });
  });
});
