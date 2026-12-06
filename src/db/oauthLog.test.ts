import { afterEach, describe, expect, it, vi } from "vitest";
import { errorCodeOf, hostOf, logOAuthStep, pathOf } from "./oauthLog";

describe("oauthLog", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("writes one JSON line with scope, step and fields", () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);

    logOAuthStep("token", { status: 200 });

    expect(info).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(info.mock.calls[0]?.[0]))).toEqual({
      scope: "oauth",
      step: "token",
      status: 200,
    });
  });

  it("keeps only the path of a destination", () => {
    expect(pathOf("/oauth/authorize?client_id=c1&state=s")).toBe(
      "/oauth/authorize",
    );
    expect(pathOf("/app/connect")).toBe("/app/connect");
  });

  it("keeps only the host of a redirect", () => {
    expect(hostOf("https://chatgpt.com/connector/oauth/x?code=abc")).toBe(
      "chatgpt.com",
    );
    expect(hostOf("not a url")).toBe("unparsable");
  });

  it("reads the error code of a redirect", () => {
    expect(errorCodeOf("https://chatgpt.com/cb?error=access_denied")).toBe(
      "access_denied",
    );
    expect(errorCodeOf("https://chatgpt.com/cb?code=abc")).toBeNull();
    expect(errorCodeOf("not a url")).toBeNull();
  });
});
