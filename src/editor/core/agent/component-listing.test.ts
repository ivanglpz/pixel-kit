import { describe, expect, it } from "vitest";
import { toComponentListing } from "@/editor/core/agent/component-listing";
import {
  BUTTON_ID,
  buttonDocument,
  CANVAS_PAGE_ID,
  LABEL_ID,
  LIBRARY_PAGE_ID,
} from "@/editor/core/components/test-fixtures";
import { makeDoc, makePage } from "@/editor/core/variables/test-fixtures";

const NO_LIMITS = { maxRows: 100, maxSlots: 100 };

describe("toComponentListing", () => {
  it("lists each component with its page, instance count and slots", () => {
    const listing = toComponentListing(buttonDocument([]), null, NO_LIMITS);
    expect(listing.componentsPageId).toBe(LIBRARY_PAGE_ID);
    expect(listing.components).toEqual([
      {
        id: BUTTON_ID,
        name: BUTTON_ID,
        pageId: LIBRARY_PAGE_ID,
        page: expect.any(String),
        set: null,
        variant: null,
        status: "active",
        instances: 1,
      },
    ]);
    expect(listing.slots).toEqual([
      {
        component: BUTTON_ID,
        path: LABEL_ID,
        layer: LABEL_ID,
        kind: "TEXT",
        props: "text fillColor visible",
      },
    ]);
  });

  it("filters by name and returns a null components page when there is none", () => {
    const listing = toComponentListing(buttonDocument([]), "card", NO_LIMITS);
    expect(listing.components).toEqual([]);
    expect(
      toComponentListing(
        makeDoc([makePage(CANVAS_PAGE_ID, [])], []),
        null,
        NO_LIMITS,
      ).componentsPageId,
    ).toBeNull();
  });
});

describe("toComponentListing", () => {
  it("cuts the slots past the limit and says it was truncated", () => {
    const listing = toComponentListing(buttonDocument([]), null, {
      maxRows: 100,
      maxSlots: 0,
    });
    expect(listing.components).toHaveLength(1);
    expect(listing.slots).toEqual([]);
    expect(listing.truncated).toBe(true);
  });
});
