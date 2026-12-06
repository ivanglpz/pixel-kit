import type { NextApiRequest, NextApiResponse } from "next";
import { describe, expect, it, vi } from "vitest";
import { verifyToken } from "../accessTokens";
import { withAccessToken } from "./accessToken";

vi.mock("../ports/database", () => ({ getDatabase: vi.fn() }));
vi.mock("../accessTokens", () => ({ verifyToken: vi.fn() }));
vi.mock("@/analytics/server", () => ({ captureServerEvent: vi.fn() }));

function reply() {
  const json = vi.fn();
  const setHeader = vi.fn();
  const status = vi.fn(() => ({ json }));
  return {
    res: { setHeader, status } as never as NextApiResponse,
    json,
    status,
    setHeader,
  };
}

function request(
  body: unknown,
  extraHeaders: Readonly<Record<string, string>> = {},
): NextApiRequest {
  return {
    method: "POST",
    body,
    headers: {
      host: "pixel-kit.test",
      "x-forwarded-proto": "https",
      ...extraHeaders,
    },
  } as never;
}

const handled = vi.fn(async () => undefined);

const run = withAccessToken(() => ({ kind: "ok", cost: 1 }), handled);

describe("withAccessToken without a token", () => {
  it("answers a tool call with 200, isError and the oauth challenge", async () => {
    const { res, json, status, setHeader } = reply();
    await run(request({ jsonrpc: "2.0", id: 3, method: "tools/call" }), res);

    expect(status).toHaveBeenCalledWith(200);
    expect(setHeader).not.toHaveBeenCalled();
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 3,
        result: expect.objectContaining({
          isError: true,
          _meta: {
            "mcp/www_authenticate": [
              expect.stringContaining('error="invalid_token"'),
            ],
          },
        }),
      }),
    );
  });

  it("keeps the plain JSON-RPC error for other methods", async () => {
    const { res, json, status } = reply();
    await run(
      request({ jsonrpc: "2.0", id: 4, method: "resources/read" }),
      res,
    );

    expect(status).toHaveBeenCalledWith(401);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.anything(), id: 4 }),
    );
  });
});

describe("withAccessToken with an invalid token", () => {
  it("answers a tool call with 401, the header and the oauth challenge", async () => {
    vi.mocked(verifyToken).mockResolvedValueOnce({ kind: "invalid" });
    const { res, json, status, setHeader } = reply();
    await run(
      request(
        { jsonrpc: "2.0", id: 5, method: "tools/call" },
        { authorization: `Bearer pk_${"a".repeat(43)}` },
      ),
      res,
    );

    expect(status).toHaveBeenCalledWith(401);
    expect(setHeader).toHaveBeenCalledWith(
      "WWW-Authenticate",
      expect.stringContaining("resource_metadata="),
    );
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 5,
        result: expect.objectContaining({ isError: true }),
      }),
    );
  });
});

describe("withAccessToken discovery", () => {
  it("serves initialize and tools/list without a token", async () => {
    handled.mockClear();
    const { res } = reply();
    await run(request({ jsonrpc: "2.0", id: 1, method: "tools/list" }), res);

    expect(handled).toHaveBeenCalledTimes(1);
  });

  it("never serves tools/call without a token", async () => {
    handled.mockClear();
    const { res } = reply();
    await run(request({ jsonrpc: "2.0", id: 2, method: "tools/call" }), res);

    expect(handled).not.toHaveBeenCalled();
  });
});
