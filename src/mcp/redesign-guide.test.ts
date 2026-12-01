import { describe, expect, it } from "vitest";
import { REDESIGN_GUIDE, REDESIGN_GUIDE_OPERATIONS } from "./redesign-guide";
import { operationSchema } from "./schemas";

const OPERATION_KINDS: readonly string[] = operationSchema.options.map(
  (option) => option.shape.kind.value,
);

describe("REDESIGN_GUIDE", () => {
  it("only names operations that apply_operations accepts", () => {
    expect(
      REDESIGN_GUIDE_OPERATIONS.filter(
        (kind) => !OPERATION_KINDS.includes(kind),
      ),
    ).toEqual([]);
  });

  it("names every operation it lists", () => {
    expect(
      REDESIGN_GUIDE_OPERATIONS.filter(
        (kind) => !REDESIGN_GUIDE.includes(kind),
      ),
    ).toEqual([]);
  });

  it("walks the five steps in order", () => {
    const steps = [
      "## 1. Tokens",
      "## 2. Components",
      "## 3.",
      "## 4. The rest in batches",
      "## 5. Review",
    ].map((heading) => REDESIGN_GUIDE.indexOf(heading));
    expect(steps.every((position) => position >= 0)).toBe(true);
    expect([...steps].sort((a, b) => a - b)).toEqual(steps);
  });
});
