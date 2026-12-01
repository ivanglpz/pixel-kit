import { describe, expect, it } from "vitest";
import { instanceChildId } from "@/editor/agent";
import { operationSchemaFor } from "./schemas";

const MAKE_COMPONENT = { kind: "make_component", target: "card" };
const VIRTUAL_UPDATE = {
  kind: "update",
  target: instanceChildId("i", "c"),
  props: { text: "Pay" },
};

describe("operationSchemaFor", () => {
  it("treats make_component as an unknown op with the flag off", () => {
    expect(operationSchemaFor(false).safeParse(MAKE_COMPONENT).success).toBe(
      false,
    );
  });

  it("accepts make_component with the flag on", () => {
    expect(operationSchemaFor(true).safeParse(MAKE_COMPONENT).success).toBe(
      true,
    );
  });

  it("accepts an image override on instance>child with the flag on", () => {
    expect(
      operationSchemaFor(true).safeParse({
        kind: "update",
        target: instanceChildId("i", "c"),
        image: { assetId: "asset-1" },
      }).success,
    ).toBe(true);
  });

  it("accepts an instance>child target on update only with the flag on", () => {
    expect(operationSchemaFor(true).safeParse(VIRTUAL_UPDATE).success).toBe(
      true,
    );
    expect(operationSchemaFor(false).safeParse(VIRTUAL_UPDATE).success).toBe(
      false,
    );
  });
});
