import type { ServerResponse } from "node:http";
import { describe, expect, it } from "vitest";
import { toServerSideResult } from "./publicPageResponse";

function fakeResponse() {
  const headers = new Map<string, string>();
  const res = {
    statusCode: 200,
    setHeader: (name: string, value: string) => headers.set(name, value),
  };
  return { res, headers };
}

describe("toServerSideResult", () => {
  it("answers a permanent redirect that is never cached", () => {
    const { res, headers } = fakeResponse();
    const result = toServerSideResult(res as unknown as ServerResponse, {
      kind: "redirect",
      destination: "/o/drafs",
    });
    expect(result).toEqual({
      redirect: { destination: "/o/drafs", permanent: true },
    });
    expect(headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("sets the status and cache header of a page", () => {
    const { res, headers } = fakeResponse();
    const result = toServerSideResult(res as unknown as ServerResponse, {
      kind: "page",
      props: { value: 1 },
      status: 404,
      cacheControl: "public, s-maxage=60",
    });
    expect(result).toEqual({ props: { value: 1 } });
    expect(res.statusCode).toBe(404);
    expect(headers.get("Cache-Control")).toBe("public, s-maxage=60");
  });
});
