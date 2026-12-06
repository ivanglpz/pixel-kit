import { describe, expect, it, vi } from "vitest";
import { startAnalyticsOutsideEmbed } from "./useInitAnalytics";

describe("startAnalyticsOutsideEmbed", () => {
  it("starts analytics on regular pages", () => {
    const start = vi.fn();

    startAnalyticsOutsideEmbed("/app", start);

    expect(start).toHaveBeenCalledTimes(1);
  });

  it("never starts analytics on the signed preview link", () => {
    const start = vi.fn();

    startAnalyticsOutsideEmbed("/embed/v1.a.b", start);
    startAnalyticsOutsideEmbed("/es/embed/v1.a.b", start);

    expect(start).not.toHaveBeenCalled();
  });
});
