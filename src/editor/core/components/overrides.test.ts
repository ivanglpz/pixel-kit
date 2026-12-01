import { describe, expect, it } from "vitest";
import {
  mergeOverrides,
  rebaseOverrides,
  remapOverrides,
  type ComponentLayer,
} from "@/editor/core/components/overrides";
import type { InstanceOverride } from "@/editor/core/components/types";

const FROM: readonly ComponentLayer[] = [
  { path: "", namePath: "", id: "primary" },
  { path: "title", namePath: "Title", id: "title" },
  { path: "icon", namePath: "Icon", id: "icon" },
  { path: "badge", namePath: "Badge", id: "badge" },
];

const TO: readonly ComponentLayer[] = [
  { path: "", namePath: "", id: "secondary" },
  { path: "title", namePath: "Title", id: "title" },
  { path: "icon-2", namePath: "Icon", id: "icon-2" },
];

describe("remapOverrides", () => {
  it("keeps overrides by layer id, then by name path, and drops the rest", () => {
    const overrides: readonly InstanceOverride[] = [
      { path: "title", prop: "text", value: "Hello" },
      { path: "icon", prop: "strokeColor", value: "#ff0000" },
      { path: "badge", prop: "visible", value: false },
      { path: "", prop: "width", value: 200 },
    ];

    expect(remapOverrides(overrides, FROM, TO)).toEqual([
      { path: "title", prop: "text", value: "Hello" },
      { path: "icon-2", prop: "strokeColor", value: "#ff0000" },
      { path: "", prop: "width", value: 200 },
    ]);
  });
});

describe("mergeOverrides", () => {
  it("replaces the same key and clears the requested keys", () => {
    const current: readonly InstanceOverride[] = [
      { path: "title", prop: "text", value: "Old" },
      { path: "icon", prop: "visible", value: false },
    ];

    expect(
      mergeOverrides(
        current,
        [{ path: "title", prop: "text", value: "New" }],
        [{ path: "icon", prop: "visible" }],
      ),
    ).toEqual([{ path: "title", prop: "text", value: "New" }]);
  });
});

describe("rebaseOverrides", () => {
  it("moves nested paths under the prefix and keeps size only on the root", () => {
    const overrides: readonly InstanceOverride[] = [
      { path: "card>title", prop: "text", value: "Nested" },
      { path: "other", prop: "text", value: "Elsewhere" },
      { path: "", prop: "width", value: 300 },
    ];

    expect(rebaseOverrides(overrides, "card")).toEqual([
      { path: "title", prop: "text", value: "Nested" },
    ]);
  });
});
