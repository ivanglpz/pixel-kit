import { describe, expect, it } from "vitest";
import { instanceChildId } from "@/editor/core/components/address";
import { EMPTY_VARIABLE_INDEX } from "@/editor/core/document";
import {
  parseNodeSpec,
  parsePropPatch,
  type NodeDraft,
} from "@/editor/core/agent/node-spec";
import {
  toCommands,
  type AgentOperation,
  type AgentResources,
} from "@/editor/core/agent/to-commands";
import type { Command } from "@/editor/core/commands/types";
import type { ImageRef } from "@/editor/core/types";
import type { DocumentState, PageState } from "@/editor/core/document";
import {
  BUTTON_ID,
  buttonNodes,
  CANVAS_PAGE_ID,
  canvasPage,
  component,
  documentOf,
  instance,
  INSTANCE_ID,
  LABEL_ID,
  LIBRARY_PAGE_ID,
  libraryPage,
  node,
} from "@/editor/core/components/test-fixtures";
import {
  color,
  makeCollection,
  makeDoc,
  makePage,
  makeVariable,
} from "@/editor/core/variables/test-fixtures";

const PAGE: PageState = {
  id: "page-1",
  status: "loaded",
  name: "Page 1",
  color: "#242424",
  isVisible: true,
  viewport: { scale: { x: 1, y: 1 }, position: { x: 0, y: 0 } },
  variableModeId: null,
  role: "canvas",
  rootIds: [],
  nodes: {},
};

const DOC: DocumentState = {
  schemaVersion: 1,
  pages: [PAGE],
  currentPageId: PAGE.id,
  version: 0,
  savedVersion: 0,
  dirty: [],
  variables: EMPTY_VARIABLE_INDEX,
};

function sequentialIds(): () => string {
  const counter = { current: 0 };
  return () => {
    counter.current += 1;
    return `id-${counter.current}`;
  };
}

function draft(raw: unknown): NodeDraft {
  const result = parseNodeSpec(raw, "node");
  if (result.kind !== "ok") throw new Error(result.message);
  return result.draft;
}

function run(operations: readonly AgentOperation[]) {
  return toCommands(DOC, {
    pageId: null,
    operations,
    resources: { images: {}, icons: {} },
    createId: sequentialIds(),
  });
}

describe("toCommands", () => {
  it("resolves a $ref to the id created earlier in the batch", () => {
    const result = run([
      {
        kind: "create",
        ref: "card",
        parent: null,
        index: null,
        node: draft({ kind: "FRAME" }),
      },
      {
        kind: "update",
        target: "$card",
        props: { fillColor: "#ff0000" },
        image: null,
        variables: [],
      },
    ]);
    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    expect(result.created).toEqual({ card: "id-1" });
    expect(result.commands[1]).toEqual({
      kind: "setProps",
      pageId: PAGE.id,
      nodeIds: ["id-1"],
      props: { fillColor: "#ff0000" },
    });
  });
});

describe("toCommands", () => {
  it("returns the operation index for an unknown $ref", () => {
    const result = run([
      {
        kind: "create",
        ref: "card",
        parent: null,
        index: null,
        node: draft({ kind: "FRAME" }),
      },
      { kind: "delete", targets: ["$missing"] },
    ]);
    expect(result).toEqual({
      kind: "error",
      index: 1,
      reason: "unknown-ref",
      subject: "$missing",
    });
  });

  it("rejects deleting the last page", () => {
    expect(run([{ kind: "delete_page", page: PAGE.id }])).toEqual({
      kind: "error",
      index: 0,
      reason: "last-page",
      subject: null,
    });
  });
});

function iconBatchResult() {
  const icon = draft({
    kind: "ICON",
    props: { fillColor: "#ff0000" },
    icon: { catalogId: "mdi", name: "home" },
  });
  return toCommands(DOC, {
    pageId: null,
    operations: [
      { kind: "create", ref: "icon", parent: null, index: null, node: icon },
      {
        kind: "update",
        target: "$icon",
        props: { fillColor: "#00ff00" },
        image: null,
        variables: [],
      },
    ],
    resources: {
      images: {},
      icons: {
        "mdi:home:default": {
          src: "data:image/svg+xml;charset=utf-8,%3Csvg%2F%3E",
          width: 24,
          height: 24,
          name: "mdi:home",
        },
      },
    },
    createId: sequentialIds(),
  });
}

describe("toCommands", () => {
  it("[B1] keeps the catalog reference and the color of an ICON", () => {
    const result = iconBatchResult();
    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    expect(result.commands[0]).toMatchObject({
      kind: "createNode",
      node: {
        kind: "ICON",
        props: {
          strokeColor: "#ff0000",
          image: { name: "mdi:home" },
          label: "mdi:home",
        },
      },
    });
    expect(result.commands[1]).toEqual({
      kind: "setProps",
      pageId: PAGE.id,
      nodeIds: ["id-1"],
      props: { fillColor: "#00ff00", strokeColor: "#00ff00" },
    });
  });
});

describe("fontFamily validation", () => {
  it("rejects a family outside the catalog and names search_fonts", () => {
    const result = parseNodeSpec(
      { kind: "TEXT", props: { fontFamily: "Helvetica Neue" } },
      "operations[0].node",
    );
    expect(result.kind).toBe("invalid");
    if (result.kind !== "invalid") return;
    expect(result.path).toBe("operations[0].node.props.fontFamily");
    expect(result.message).toContain("search_fonts");
  });

  it("rejects a family outside the catalog in an update patch", () => {
    const result = parsePropPatch(
      { fontFamily: "Helvetica Neue" },
      "operations[1].props",
    );
    expect(result.kind).toBe("invalid");
    if (result.kind !== "invalid") return;
    expect(result.message).toContain("search_fonts");
  });

  it.each(["Arial", "Fredoka"])("accepts the catalog family %s", (family) => {
    const result = parseNodeSpec(
      { kind: "TEXT", props: { fontFamily: family, fontWeight: "900" } },
      "operations[0].node",
    );
    expect(result.kind).toBe("ok");
  });
});

const LIME = makeVariable("var-lime", "brand/lime", "color", {
  "mode-light": color("#a3e635"),
  "mode-dark": color("#65a30d"),
});
const VARIABLE_DOC = makeDoc(
  [makePage("page-1", [])],
  [makeCollection([LIME])],
);

function runWithVariables(operations: readonly AgentOperation[]) {
  return toCommands(VARIABLE_DOC, {
    pageId: null,
    operations,
    resources: { images: {}, icons: {} },
    createId: sequentialIds(),
  });
}

describe("toCommands with variables", () => {
  it('turns { var: "brand/lime" } on fillColor into createNode + bindVariable with the id', () => {
    const result = runWithVariables([
      {
        kind: "create",
        ref: "card",
        parent: null,
        index: null,
        node: draft({
          kind: "FRAME",
          props: { fillColor: { var: "brand/lime" } },
        }),
      },
    ]);
    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    expect(result.commands.map((command) => command.kind)).toEqual([
      "createNode",
      "bindVariable",
    ]);
    expect(result.commands[1]).toEqual({
      kind: "bindVariable",
      pageId: "page-1",
      nodeIds: ["id-1"],
      prop: "fillColor",
      variableId: "var-lime",
    });
  });
});

describe("toCommands with variables", () => {
  it("rejects an unknown variable name with unknown-variable and the operation index", () => {
    const result = runWithVariables([
      {
        kind: "create",
        ref: "card",
        parent: null,
        index: null,
        node: draft({ kind: "FRAME" }),
      },
      {
        kind: "create",
        ref: null,
        parent: "$card",
        index: null,
        node: draft({ kind: "FRAME", props: { fillColor: { var: "nope" } } }),
      },
    ]);
    expect(result).toEqual({
      kind: "error",
      index: 1,
      reason: "unknown-variable",
      subject: "nope",
    });
  });
});

const OTHER_ID = "other";
const CARD_ID = "card";
const PHOTO_ID = "photo";
const CARD_INSTANCE_ID = "card-instance";
const PHOTO_ASSET_ID = "asset-1";
const PHOTO: ImageRef = {
  src: "https://example.com/photo.webp",
  width: 200,
  height: 100,
  name: "photo",
};
const NO_RESOURCES: AgentResources = { images: {}, icons: {} };
const DOC_WITH_COMPONENTS = documentOf([
  libraryPage([
    ...buttonNodes("Buy"),
    component(OTHER_ID, null, [], { width: 80, height: 32 }),
    component(CARD_ID, null, [PHOTO_ID], { width: 200, height: 100 }),
    node(PHOTO_ID, CARD_ID, [], { width: 200, height: 100 }, "IMAGE"),
  ]),
  canvasPage(CANVAS_PAGE_ID, [
    instance(INSTANCE_ID, null, BUTTON_ID, [], { x: 300, y: 200 }),
    instance(CARD_INSTANCE_ID, null, CARD_ID, [], { x: 0, y: 400 }),
  ]),
]);

function runOn(
  operations: readonly AgentOperation[],
  pageId: string = CANVAS_PAGE_ID,
  resources: AgentResources = NO_RESOURCES,
) {
  return toCommands(DOC_WITH_COMPONENTS, {
    pageId,
    operations,
    resources,
    createId: sequentialIds(),
  });
}

function hasSync(commands: readonly Command[]): boolean {
  return commands.some((command) => command.kind === "syncInstances");
}

describe("toCommands with components", () => {
  it("turns insert_instance into insertInstance and names the new instance", () => {
    const result = runOn([
      {
        kind: "insert_instance",
        ref: "cta",
        component: BUTTON_ID,
        variant: [],
        parent: null,
        index: null,
        x: 10,
        y: 20,
      },
    ]);
    if (result.kind !== "ok") throw new Error(result.reason);
    expect(result.commands[0]).toEqual({
      kind: "insertInstance",
      pageId: CANVAS_PAGE_ID,
      parentId: null,
      index: null,
      nodeId: "id-1",
      componentId: BUTTON_ID,
      x: 10,
      y: 20,
    });
    expect(result.created).toEqual({ cta: "id-1" });
  });
});

describe("toCommands with components", () => {
  it("turns swap_instance into swapInstance", () => {
    const result = runOn([
      {
        kind: "swap_instance",
        target: INSTANCE_ID,
        component: OTHER_ID,
        variant: [],
      },
    ]);
    if (result.kind !== "ok") throw new Error(result.reason);
    expect(result.commands[0]).toEqual({
      kind: "swapInstance",
      pageId: CANVAS_PAGE_ID,
      instanceId: INSTANCE_ID,
      componentId: OTHER_ID,
    });
  });

  it("saves an update on instance>child as an override", () => {
    const result = runOn([
      {
        kind: "update",
        target: instanceChildId(INSTANCE_ID, LABEL_ID),
        props: { text: "Pay" },
        image: null,
        variables: [],
      },
    ]);
    if (result.kind !== "ok") throw new Error(result.reason);
    expect(result.commands[0]).toEqual({
      kind: "setOverrides",
      pageId: CANVAS_PAGE_ID,
      instanceId: INSTANCE_ID,
      set: [{ path: LABEL_ID, prop: "text", value: "Pay" }],
      clear: [],
    });
  });
});

describe("toCommands with components", () => {
  it("rejects a prop that can't be overridden and names the component", () => {
    expect(
      runOn([
        {
          kind: "update",
          target: instanceChildId(INSTANCE_ID, LABEL_ID),
          props: { fontSize: 30 },
          image: null,
          variables: [],
        },
      ]),
    ).toEqual({
      kind: "error",
      index: 0,
      reason: "not-overridable",
      subject: BUTTON_ID,
    });
  });
});

describe("toCommands with components", () => {
  it("saves image.assetId on an IMAGE layer inside an instance as an override", () => {
    const result = runOn(
      [
        {
          kind: "update",
          target: instanceChildId(CARD_INSTANCE_ID, PHOTO_ID),
          props: {},
          image: { assetId: PHOTO_ASSET_ID },
          variables: [],
        },
      ],
      CANVAS_PAGE_ID,
      { images: { [PHOTO_ASSET_ID]: PHOTO }, icons: {} },
    );
    if (result.kind !== "ok") throw new Error(result.reason);
    expect(result.commands[0]).toEqual({
      kind: "setOverrides",
      pageId: CANVAS_PAGE_ID,
      instanceId: CARD_INSTANCE_ID,
      set: [{ path: PHOTO_ID, prop: "image", value: PHOTO }],
      clear: [],
    });
  });
});

describe("toCommands with components", () => {
  it("rejects an image override on a TEXT layer", () => {
    expect(
      runOn(
        [
          {
            kind: "update",
            target: instanceChildId(INSTANCE_ID, LABEL_ID),
            props: {},
            image: { assetId: PHOTO_ASSET_ID },
            variables: [],
          },
        ],
        CANVAS_PAGE_ID,
        { images: { [PHOTO_ASSET_ID]: PHOTO }, icons: {} },
      ),
    ).toEqual({
      kind: "error",
      index: 0,
      reason: "not-overridable",
      subject: BUTTON_ID,
    });
  });
});

describe("toCommands with components", () => {
  it("rejects image on a layer outside an instance", () => {
    expect(
      runOn([
        {
          kind: "update",
          target: INSTANCE_ID,
          props: {},
          image: { assetId: PHOTO_ASSET_ID },
          variables: [],
        },
      ]),
    ).toEqual({
      kind: "error",
      index: 0,
      reason: "image-needs-instance-layer",
      subject: INSTANCE_ID,
    });
  });
});

describe("toCommands with components", () => {
  it("rejects an update on a layer the instance doesn't have", () => {
    const missingId = instanceChildId(INSTANCE_ID, "missing");
    expect(
      runOn([
        {
          kind: "update",
          target: missingId,
          props: { text: "Pay" },
          image: null,
          variables: [],
        },
      ]),
    ).toEqual({
      kind: "error",
      index: 0,
      reason: "unknown-node",
      subject: missingId,
    });
  });
});

describe("toCommands with components", () => {
  it("syncs instances when the batch edits a component layer", () => {
    const result = runOn(
      [
        {
          kind: "update",
          target: LABEL_ID,
          props: { text: "Pay" },
          image: null,
          variables: [],
        },
      ],
      LIBRARY_PAGE_ID,
    );
    if (result.kind !== "ok") throw new Error(result.reason);
    expect(result.commands).toContainEqual({
      kind: "syncInstances",
      pageId: CANVAS_PAGE_ID,
    });
  });

  it("doesn't sync instances when no component changed", () => {
    const result = runOn([
      { kind: "move", targets: [INSTANCE_ID], dx: 10, dy: 0 },
    ]);
    if (result.kind !== "ok") throw new Error(result.reason);
    expect(hasSync(result.commands)).toBe(false);
  });
});

describe("toCommands with components", () => {
  it("rejects a second components page", () => {
    expect(
      runOn([
        {
          kind: "create_page",
          ref: null,
          name: "More components",
          color: null,
          index: null,
          role: "components",
        },
      ]),
    ).toEqual({
      kind: "error",
      index: 0,
      reason: "components-page-exists",
      subject: "More components",
    });
  });
});
