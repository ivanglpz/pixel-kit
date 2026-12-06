import { describe, expect, it } from "vitest";
import { TOOL_REGISTRY } from "./registry";
import { DESIGN_WIDGET_URI } from "./widget/design-widget";

const MAX_TOOL_NAME_LENGTH = 64;
const NAME_PATTERN = /^[a-z][a-z0-9_]*$/;
const ORDER_PHRASES = [
  /\bignore\b/i,
  /\bdisregard\b/i,
  /\byou must\b/i,
  /\balways call\b/i,
  /\bnever tell\b/i,
  /\bdo not tell\b/i,
  /\bwithout (asking|telling)\b/i,
];

function namesOf(
  predicate: (tool: (typeof TOOL_REGISTRY)[number]) => boolean,
): readonly string[] {
  return TOOL_REGISTRY.filter(predicate).map((tool) => tool.name);
}

describe("TOOL_REGISTRY names and text", () => {
  it("has unique names that fit the 64 character limit", () => {
    const names = TOOL_REGISTRY.map((tool) => tool.name);

    expect(new Set(names).size).toBe(names.length);
    expect(
      namesOf(
        (tool) =>
          tool.name.length > MAX_TOOL_NAME_LENGTH ||
          !NAME_PATTERN.test(tool.name),
      ),
    ).toEqual([]);
  });

  it("gives every tool a title and a description", () => {
    expect(
      namesOf((tool) => tool.title.trim() === "" || tool.description === ""),
    ).toEqual([]);
  });

  it("describes tools without giving orders to the model", () => {
    expect(
      namesOf((tool) =>
        ORDER_PHRASES.some((phrase) => phrase.test(tool.description)),
      ),
    ).toEqual([]);
  });

  it("adds the user data note to tools that return user content", () => {
    expect(
      namesOf(
        (tool) =>
          tool.returnsUserContent && !tool.description.includes("user data"),
      ),
    ).toEqual([]);
    expect(namesOf((tool) => tool.returnsUserContent).length).toBeGreaterThan(
      0,
    );
  });
});

describe("TOOL_REGISTRY annotations", () => {
  it("marks every delete tool as destructive", () => {
    const deletes = namesOf((tool) => tool.name.startsWith("delete_"));

    expect(deletes.length).toBeGreaterThan(0);
    expect(
      namesOf(
        (tool) =>
          tool.name.startsWith("delete_") && tool.access !== "destructive",
      ),
    ).toEqual([]);
  });

  it("keeps read tools idempotent and closed to the outside world", () => {
    expect(
      namesOf((tool) => tool.access === "read" && !tool.idempotent),
    ).toEqual([]);
    expect(namesOf((tool) => tool.access === "read" && tool.openWorld)).toEqual(
      [],
    );
  });

  it("marks only the tools that reach outside as open world", () => {
    expect(namesOf((tool) => tool.openWorld).toSorted()).toEqual([
      "upload_image_from_url",
    ]);
  });

  it("charges at least one call per tool", () => {
    expect(namesOf((tool) => tool.cost < 1)).toEqual([]);
  });
});

describe("TOOL_REGISTRY widgets", () => {
  it("registers show_design as a read, idempotent, closed tool with the viewer", () => {
    const tool = TOOL_REGISTRY.find((entry) => entry.name === "show_design");

    expect(tool).toMatchObject({
      access: "read",
      idempotent: true,
      openWorld: false,
      widgetUri: DESIGN_WIDGET_URI,
    });
  });

  it("only lets read tools open the design viewer", () => {
    const withWidget = TOOL_REGISTRY.filter((tool) => tool.widgetUri !== null);

    expect(withWidget.length).toBeGreaterThan(0);
    expect(withWidget.filter((tool) => tool.access !== "read")).toEqual([]);
    expect(
      withWidget.filter((tool) => tool.widgetUri !== DESIGN_WIDGET_URI),
    ).toEqual([]);
  });
});
