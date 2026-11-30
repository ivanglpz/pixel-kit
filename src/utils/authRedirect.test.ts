import { describe, expect, it } from "vitest";
import { safeNext } from "@/utils/authRedirect";

describe("safeNext", () => {
  it("accepts a path inside /app", () => {
    expect(safeNext("/app/guest-import")).toBe("/app/guest-import");
    expect(safeNext("/app")).toBe("/app");
  });

  it("rejects other hosts, protocols and paths outside /app", () => {
    expect(safeNext("//evil.com")).toBeNull();
    expect(safeNext("https://evil.com/app")).toBeNull();
    expect(safeNext("/guest")).toBeNull();
    expect(safeNext("/application")).toBeNull();
    expect(safeNext("/app/../guest")).toBeNull();
    expect(safeNext("/app\\evil")).toBeNull();
  });

  it("rejects a missing or repeated query value", () => {
    expect(safeNext(undefined)).toBeNull();
    expect(safeNext(["/app/guest-import"])).toBeNull();
  });
});
