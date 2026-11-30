import { afterEach, describe, expect, it, vi } from "vitest";
import { isEntityId, newEntityId } from "@/utils/ids";

describe("isEntityId", () => {
  it.each(["507f1f77bcf86cd799439011", "65a1b2c3d4e5f60718293a4b"])(
    "accepts the Mongo id %s",
    (id) => {
      expect(isEntityId(id)).toBe(true);
    },
  );

  it.each([
    ["a 12-character string", "abcdefghijkl"],
    ["a 23-character hex", "507f1f77bcf86cd79943901"],
    ["a 25-character hex", "507f1f77bcf86cd7994390112"],
    ["a non-hex 24-character string", "507f1f77bcf86cd79943901z"],
    ["an empty string", ""],
  ])("rejects %s", (_label, id) => {
    expect(isEntityId(id)).toBe(false);
  });

  it.each([null, 42, { id: "507f1f77bcf86cd799439011" }])(
    "rejects the non-string %j",
    (value) => {
      expect(isEntityId(value)).toBe(false);
    },
  );
});

describe("newEntityId", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns a valid entity id", () => {
    expect(isEntityId(newEntityId())).toBe(true);
  });

  it("starts with the current time in seconds, like an ObjectId", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-29T12:00:00.000Z"));
    const seconds = Date.parse("2026-11-29T12:00:00.000Z") / 1000;
    expect(newEntityId().slice(0, 8)).toBe(seconds.toString(16));
  });

  it("returns a different id on each call", () => {
    expect(newEntityId()).not.toBe(newEntityId());
  });
});
