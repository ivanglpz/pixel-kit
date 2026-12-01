import { describe, expect, it } from "vitest";
import { instanceChildId } from "@/editor/agent";
import { operationSchema } from "./schemas";

describe("operationSchema", () => {
  it("accepts make_component", () => {
    expect(
      operationSchema.safeParse({ kind: "make_component", target: "card" })
        .success,
    ).toBe(true);
  });

  it("accepts an image override on instance>child", () => {
    expect(
      operationSchema.safeParse({
        kind: "update",
        target: instanceChildId("i", "c"),
        image: { assetId: "asset-1" },
      }).success,
    ).toBe(true);
  });

  it("accepts an instance>child target on update", () => {
    expect(
      operationSchema.safeParse({
        kind: "update",
        target: instanceChildId("i", "c"),
        props: { text: "Pay" },
      }).success,
    ).toBe(true);
  });
});
