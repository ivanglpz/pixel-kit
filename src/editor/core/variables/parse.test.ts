import { describe, expect, it } from "vitest";
import { parseVariableCollection } from "@/editor/core/variables/parse";
import {
  COLLECTION_ID,
  DARK_MODE_ID,
  LIGHT_MODE_ID,
  ORGANIZATION_ID,
} from "@/editor/core/variables/test-fixtures";
import { expectDefined } from "@/editor/core/test-helpers";

function rawCollection(variables: readonly unknown[]): unknown {
  return {
    id: COLLECTION_ID,
    organizationId: ORGANIZATION_ID,
    name: "Tokens",
    modes: [
      { id: LIGHT_MODE_ID, name: "Light" },
      { id: DARK_MODE_ID, name: "Dark" },
    ],
    defaultModeId: LIGHT_MODE_ID,
    variables,
    rev: 4,
  };
}

describe("parseVariableCollection", () => {
  it("drops a variable whose values don't match its declared type", () => {
    const result = parseVariableCollection(
      rawCollection([
        {
          id: "gap-8",
          name: "space/gap",
          type: "number",
          values: {
            [LIGHT_MODE_ID]: { kind: "color", value: "#ffffff" },
            [DARK_MODE_ID]: { kind: "number", value: 8 },
          },
          deletedAt: null,
        },
      ]),
    );

    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    expect(result.collection.variables).toEqual([]);
    expect(result.dropped).toEqual([
      { index: 0, variableId: "gap-8", reason: "invalid-value" },
    ]);
  });
});

describe("parseVariableCollection", () => {
  it("drops a number variable outside the 0..10000 range of spacing and radius", () => {
    const result = parseVariableCollection(
      rawCollection([
        {
          id: "gap-negative",
          name: "space/gap",
          type: "number",
          values: {
            [LIGHT_MODE_ID]: { kind: "number", value: -20 },
            [DARK_MODE_ID]: { kind: "number", value: 8 },
          },
          deletedAt: null,
        },
      ]),
    );

    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    expect(result.collection.variables).toEqual([]);
    expect(expectDefined(result.dropped[0], "dropped variable").reason).toBe(
      "invalid-value",
    );
  });
});

describe("parseVariableCollection", () => {
  it("requires a value for every mode", () => {
    const result = parseVariableCollection(
      rawCollection([
        {
          id: "lime",
          name: "brand/lime",
          type: "color",
          values: { [LIGHT_MODE_ID]: { kind: "color", value: "#a3e635" } },
          deletedAt: null,
        },
      ]),
    );

    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    expect(result.collection.variables).toEqual([]);
    expect(expectDefined(result.dropped[0], "dropped variable").reason).toBe(
      "missing-mode-value",
    );
  });
});

describe("parseVariableCollection", () => {
  it("normalizes colors to lowercase long hex", () => {
    const result = parseVariableCollection(
      rawCollection([
        {
          id: "lime",
          name: " brand / lime ",
          type: "color",
          values: {
            [LIGHT_MODE_ID]: { kind: "color", value: "#A3E635" },
            [DARK_MODE_ID]: { kind: "color", value: "#AbC" },
          },
          deletedAt: null,
        },
      ]),
    );

    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    expect(result.collection.variables).toEqual([
      {
        id: "lime",
        name: "brand/lime",
        type: "color",
        values: {
          [LIGHT_MODE_ID]: { kind: "color", value: "#a3e635" },
          [DARK_MODE_ID]: { kind: "color", value: "#aabbcc" },
        },
        deletedAt: null,
      },
    ]);
  });
});

describe("parseVariableCollection", () => {
  it("returns invalid with a reason for corrupt input", () => {
    expect(parseVariableCollection("{not json")).toEqual({
      kind: "invalid",
      reason: "not-an-object",
    });
    expect(
      parseVariableCollection({
        id: COLLECTION_ID,
        organizationId: ORGANIZATION_ID,
        modes: [],
        defaultModeId: LIGHT_MODE_ID,
        variables: [],
        rev: 0,
      }),
    ).toEqual({ kind: "invalid", reason: "missing-modes" });
  });
});
