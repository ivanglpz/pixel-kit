import { describe, expect, it } from "vitest";
import { mcpLandingViewProperties } from "./useTrackMcpLandingViewed";

describe("mcpLandingViewProperties", () => {
  it("reports the first view with the session state", () => {
    expect(mcpLandingViewProperties(false, true)).toEqual({ signed_in: true });
    expect(mcpLandingViewProperties(false, false)).toEqual({
      signed_in: false,
    });
  });

  it("does not report the same view twice", () => {
    expect(mcpLandingViewProperties(true, true)).toBeNull();
  });
});
