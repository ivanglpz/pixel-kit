import { describe, expect, it } from "vitest";
import { instanceChildId } from "@/editor/core/components/address";
import { freshComponentIndex } from "@/editor/core/components/index-components";
import { resolveInstance } from "@/editor/core/components/resolve-instance";
import {
  buttonDocument,
  buttonNodes,
  CANVAS_PAGE_ID,
  canvasPage,
  component,
  documentOf,
  instance,
  INSTANCE_ID,
  LABEL_ID,
  libraryPage,
  nodeOf,
  pageOf,
} from "@/editor/core/components/test-fixtures";
import { MAX_INSTANCE_DEPTH } from "@/editor/core/components/types";
import type { DocumentState } from "@/editor/core/document";
import { expectDefined } from "@/editor/core/test-helpers";

const LABEL_VIRTUAL_ID = instanceChildId(INSTANCE_ID, LABEL_ID);

function resolveIn(doc: DocumentState, instanceId: string = INSTANCE_ID) {
  const page = pageOf(doc, CANVAS_PAGE_ID);
  return resolveInstance(
    freshComponentIndex(doc),
    page,
    nodeOf(page, instanceId),
  );
}

describe("resolveInstance", () => {
  it("applies a text and a color override on top of the component", () => {
    const resolved = resolveIn(
      buttonDocument([
        { path: LABEL_ID, prop: "text", value: "Pay" },
        { path: "", prop: "fillColor", value: "#ff0000" },
      ]),
    );

    expect(resolved.status).toBe("ok");
    const resolvedInstance = expectDefined(
      resolved.nodes[INSTANCE_ID],
      "resolved instance",
    );
    const resolvedLabel = expectDefined(
      resolved.nodes[LABEL_VIRTUAL_ID],
      "resolved label",
    );
    expect(resolvedInstance.props.fillColor).toBe("#ff0000");
    expect(resolvedInstance.props.x).toBe(300);
    expect(resolvedLabel.props.text).toBe("Pay");
    expect(resolvedLabel.overridden).toEqual(["text"]);
  });
});

describe("resolveInstance", () => {
  it("follows a component change and keeps the overrides", () => {
    const overrides = [{ path: LABEL_ID, prop: "text", value: "Pay" }] as const;
    const before = buttonDocument(overrides);
    const library = pageOf(before, "library");
    const label = nodeOf(library, LABEL_ID);
    const changedLabel = {
      ...label,
      version: label.version + 1,
      props: { ...label.props, fillColor: "#00ff00", text: "Buy now" },
    };
    const after: DocumentState = {
      ...before,
      pages: before.pages.map((page) =>
        page.id === "library"
          ? { ...page, nodes: { ...page.nodes, [LABEL_ID]: changedLabel } }
          : page,
      ),
    };

    const first = resolveIn(before);
    const second = resolveIn(after);

    const firstLabel = expectDefined(
      first.nodes[LABEL_VIRTUAL_ID],
      "first label",
    );
    const secondLabel = expectDefined(
      second.nodes[LABEL_VIRTUAL_ID],
      "second label",
    );
    expect(firstLabel.props.fillColor).toBe("#ffffff");
    expect(secondLabel.props.fillColor).toBe("#00ff00");
    expect(secondLabel.props.text).toBe("Pay");
  });
});

describe("resolveInstance", () => {
  it("returns cycle for a component that contains an instance of itself", () => {
    const doc = documentOf([
      libraryPage([
        component("loop", null, ["inner"], { width: 50, height: 50 }),
        instance("inner", "loop", "loop", []),
      ]),
      canvasPage(CANVAS_PAGE_ID, [instance(INSTANCE_ID, null, "loop", [])]),
    ]);

    expect(resolveIn(doc).status).toBe("cycle");
  });

  it("returns too-deep past MAX_INSTANCE_DEPTH nested instances", () => {
    const levels = Array.from(
      { length: MAX_INSTANCE_DEPTH + 1 },
      (_, level) => level,
    );
    const nodes = levels.flatMap((level) => {
      const id = `level-${level}`;
      const isLast = level === levels.length - 1;
      return isLast
        ? [component(id, null, [], { width: 10, height: 10 })]
        : [
            component(id, null, [`${id}-child`], { width: 10, height: 10 }),
            instance(`${id}-child`, id, `level-${level + 1}`, []),
          ];
    });
    const doc = documentOf([
      libraryPage(nodes),
      canvasPage(CANVAS_PAGE_ID, [instance(INSTANCE_ID, null, "level-0", [])]),
    ]);

    expect(resolveIn(doc).status).toBe("too-deep");
  });
});

describe("resolveInstance", () => {
  it("returns missing without throwing when the component doesn't exist", () => {
    const doc = documentOf([
      libraryPage(buttonNodes("Buy")),
      canvasPage(CANVAS_PAGE_ID, [
        instance(INSTANCE_ID, null, "gone", [], { width: 80, height: 30 }),
        instance("broken", null, null, []),
      ]),
    ]);

    const missing = resolveIn(doc);
    expect(missing.status).toBe("missing");
    expect(
      expectDefined(missing.nodes[INSTANCE_ID], "missing instance").props.width,
    ).toBe(80);
    expect(resolveIn(doc, "broken").status).toBe("missing");
    expect(resolveIn(doc).componentId).toBeNull();
  });
});
