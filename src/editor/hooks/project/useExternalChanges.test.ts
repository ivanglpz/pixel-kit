import { describe, expect, it } from "vitest";
import { failedChoiceOf, pendingChoiceOf } from "./useExternalChanges";

describe("pendingChoiceOf", () => {
  it("prefers keeping my changes, then loading the new ones", () => {
    expect(pendingChoiceOf(true, true)).toBe("keep-mine");
    expect(pendingChoiceOf(false, true)).toBe("load-new");
    expect(pendingChoiceOf(false, false)).toBeNull();
  });
});

describe("failedChoiceOf", () => {
  it("prefers keeping my changes, then loading the new ones", () => {
    expect(failedChoiceOf(true, true)).toBe("keep-mine");
    expect(failedChoiceOf(false, true)).toBe("load-new");
    expect(failedChoiceOf(false, false)).toBeNull();
  });
});
