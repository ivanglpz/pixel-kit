import { describe, expect, it } from "vitest";
import { createComponentCaches } from "@/editor/core/components/caches";
import { syncInstances } from "@/editor/core/components/sync-instances";
import {
  BUTTON_ID,
  buttonNodes,
  CANVAS_PAGE_ID,
  canvasPage,
  documentOf,
  instance,
  INSTANCE_ID,
  LIBRARY_PAGE_ID,
  libraryPage,
  node,
  nodeOf,
  pageOf,
} from "@/editor/core/components/test-fixtures";
import type { DocumentState, PageState } from "@/editor/core/document";

function widerButton(doc: DocumentState, width: number): DocumentState {
  return {
    ...doc,
    pages: doc.pages.map((page) => {
      if (page.id !== LIBRARY_PAGE_ID) return page;
      const button = nodeOf(page, BUTTON_ID);
      return {
        ...page,
        nodes: {
          ...page.nodes,
          [BUTTON_ID]: {
            ...button,
            version: button.version + 1,
            props: { ...button.props, width },
          },
        },
      };
    }),
  };
}

const PENDING_PAGE: PageState = {
  ...canvasPage("pending", []),
  status: "pending",
};

describe("syncInstances", () => {
  it("resizes instances on other pages and relays out their autolayout parent, leaving pending pages alone", () => {
    const doc = documentOf([
      libraryPage(buttonNodes("Buy")),
      PENDING_PAGE,
      canvasPage(CANVAS_PAGE_ID, [
        node("row", null, [INSTANCE_ID, "after"], {
          isLayout: true,
          flexDirection: "row",
          justifyContent: "flex-start",
          alignItems: "flex-start",
          width: 600,
          height: 100,
          gap: 10,
        }),
        instance(INSTANCE_ID, "row", BUTTON_ID, [], { x: 0, y: 0 }),
        node("after", "row", [], { x: 130, y: 0, width: 50, height: 40 }),
      ]),
    ]);

    const synced = syncInstances(
      widerButton(doc, 200),
      createComponentCaches(),
    );

    const canvas = pageOf(synced.doc, CANVAS_PAGE_ID);
    expect(nodeOf(canvas, INSTANCE_ID).props.width).toBe(200);
    expect(nodeOf(canvas, "after").props.x).toBe(210);
    expect(synced.changed).toContain(INSTANCE_ID);
    expect(pageOf(synced.doc, "pending")).toBe(PENDING_PAGE);
  });

  it("returns the same document when every instance already has the component size", () => {
    const doc = documentOf([
      libraryPage(buttonNodes("Buy")),
      canvasPage(CANVAS_PAGE_ID, [instance(INSTANCE_ID, null, BUTTON_ID, [])]),
    ]);

    const synced = syncInstances(doc, createComponentCaches());

    expect(synced.doc).toBe(doc);
    expect(synced.changed).toEqual([]);
  });
});
