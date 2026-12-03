import { describe, expect, it } from "vitest";
import { applyVariableOps } from "@/editor/core/variables/ops";
import {
  buildVariableIndex,
  resolveBinding,
} from "@/editor/core/variables/resolve";
import {
  color,
  DARK_MODE_ID,
  LIGHT_MODE_ID,
  makeCollection,
  makeVariable,
} from "@/editor/core/variables/test-fixtures";

const NOW = "2026-11-29T12:00:00.000Z";

const LIME = makeVariable("lime", "brand/lime", "color", {
  [LIGHT_MODE_ID]: color("#a3e635"),
  [DARK_MODE_ID]: color("#65a30d"),
});

const COLLECTION = makeCollection([LIME]);

describe("applyVariableOps", () => {
  it("rejects a create with a name already in use, with the op index", () => {
    const result = applyVariableOps(
      COLLECTION,
      [
        {
          kind: "createVariable",
          variable: makeVariable("ink", "brand/ink", "color", {
            [LIGHT_MODE_ID]: color("#111111"),
            [DARK_MODE_ID]: color("#eeeeee"),
          }),
        },
        {
          kind: "createVariable",
          variable: makeVariable("other-lime", "brand/lime", "color", {
            [LIGHT_MODE_ID]: color("#000000"),
            [DARK_MODE_ID]: color("#000000"),
          }),
        },
      ],
      NOW,
    );

    expect(result).toEqual({
      kind: "rejected",
      index: 1,
      reason: "duplicate-name",
    });
  });
});

describe("applyVariableOps", () => {
  it("keeps the id when renaming brand/lime to accent/lime", () => {
    const result = applyVariableOps(
      COLLECTION,
      [
        {
          kind: "updateVariable",
          variableId: "lime",
          name: "accent/lime",
          values: null,
        },
      ],
      NOW,
    );

    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    expect(result.collection.variables).toEqual([
      { ...LIME, name: "accent/lime" },
    ]);
    expect(result.collection.rev).toBe(COLLECTION.rev + 1);
  });
});

describe("applyVariableOps", () => {
  it("leaves a tombstone with deletedAt that keeps the name for a Missing chip", () => {
    const result = applyVariableOps(
      COLLECTION,
      [{ kind: "deleteVariable", variableId: "lime" }],
      NOW,
    );

    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    expect(result.collection.variables).toEqual([{ ...LIME, deletedAt: NOW }]);
    expect(
      resolveBinding(
        buildVariableIndex([result.collection]),
        { prop: "fillColor", variableId: "lime" },
        null,
      ),
    ).toEqual({ kind: "missing", name: "brand/lime" });
  });
});

describe("applyVariableOps", () => {
  it("applies none of the ops when one of them is invalid", () => {
    const result = applyVariableOps(
      COLLECTION,
      [
        {
          kind: "updateVariable",
          variableId: "lime",
          name: null,
          values: { [DARK_MODE_ID]: color("#000000") },
        },
        { kind: "deleteVariable", variableId: "nope" },
      ],
      NOW,
    );

    expect(result).toEqual({
      kind: "rejected",
      index: 1,
      reason: "unknown-variable",
    });
    expect(COLLECTION.variables).toEqual([LIME]);
  });
});
