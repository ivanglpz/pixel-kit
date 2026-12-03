import { describe, expect, it } from "vitest";
import {
  itemKey,
  HEADER_ROW_HEIGHT,
  SEE_ALL_ROW_HEIGHT,
  buildPickerRows,
  moveFocus,
  rowAt,
  rowOffsets,
  rowWindow,
  type PickerGroup,
} from "./virtual-grid";

function group(
  id: string,
  count: number,
  total: number,
  kind: PickerGroup["kind"] = "catalog",
): PickerGroup {
  return {
    id,
    kind,
    total,
    items: Array.from({ length: count }, (_, index) => ({
      catalogId: id,
      name: `${id}-${index}`,
      variant: null,
    })),
  };
}

const CELL_ROW = 40;

describe("buildPickerRows", () => {
  it("builds a header, two rows and see all per group in grouped mode", () => {
    const rows = buildPickerRows([group("lucide", 20, 100)], 4, "grouped");
    expect(rows.map((row) => row.kind)).toEqual([
      "header",
      "cells",
      "cells",
      "see-all",
    ]);
    expect(rows[2]).toMatchObject({ kind: "cells", firstIndex: 4 });
  });

  it("keeps a last incomplete row and no see all when everything fits", () => {
    const rows = buildPickerRows([group("tabler", 6, 6)], 4, "grouped");
    expect(rows.map((row) => row.kind)).toEqual(["header", "cells", "cells"]);
    const last = rows.at(2);
    expect(last?.kind === "cells" ? last.items.length : null).toBe(2);
  });
});

describe("buildPickerRows across groups and columns", () => {
  it("shows every item in single mode", () => {
    const rows = buildPickerRows([group("ph", 10, 10)], 4, "single");
    expect(rows.filter((row) => row.kind === "cells")).toHaveLength(3);
    expect(rows.some((row) => row.kind === "see-all")).toBe(false);
  });
});

describe("buildPickerRows across groups", () => {
  it("numbers items across groups and shows all recent items", () => {
    const rows = buildPickerRows(
      [group("recent", 9, 9, "recent"), group("lucide", 3, 3)],
      4,
      "grouped",
    );
    const lucideRow = rows.find(
      (row) => row.kind === "cells" && row.groupId === "lucide",
    );
    expect(lucideRow).toMatchObject({ firstIndex: 9 });
    expect(
      rows.filter((row) => row.kind === "cells" && row.groupId === "recent"),
    ).toHaveLength(3);
  });

  it("recalculates rows when the columns change", () => {
    const groups = [group("lucide", 12, 12)];
    expect(buildPickerRows(groups, 4, "single")).toHaveLength(4);
    expect(buildPickerRows(groups, 6, "single")).toHaveLength(3);
  });
});

const windowRows = buildPickerRows([group("lucide", 40, 40)], 4, "single");
const windowOffsets = rowOffsets(windowRows, CELL_ROW);

describe("rowOffsets", () => {
  it("accumulates fixed heights per row kind", () => {
    expect(windowOffsets[1]).toBe(HEADER_ROW_HEIGHT);
    expect(windowOffsets[2]).toBe(HEADER_ROW_HEIGHT + CELL_ROW);
    const seeAll = rowOffsets(
      buildPickerRows([group("tabler", 20, 50)], 4, "grouped"),
      CELL_ROW,
    );
    expect(seeAll.at(-1)).toBe(
      HEADER_ROW_HEIGHT + 2 * CELL_ROW + SEE_ALL_ROW_HEIGHT,
    );
  });
});

describe("rowAt", () => {
  it("finds the first visible row with a binary search", () => {
    expect(rowAt(windowOffsets, 0)).toBe(0);
    expect(rowAt(windowOffsets, HEADER_ROW_HEIGHT)).toBe(1);
    expect(rowAt(windowOffsets, HEADER_ROW_HEIGHT + CELL_ROW * 3 + 1)).toBe(4);
  });
});

describe("rowWindow", () => {
  it("adds overscan and clamps at the end", () => {
    const scrollTop = HEADER_ROW_HEIGHT + CELL_ROW * 5;
    expect(rowWindow(windowOffsets, scrollTop, CELL_ROW * 2, 1)).toEqual({
      start: 5,
      end: 9,
    });
    expect(
      rowWindow(windowOffsets, windowOffsets.at(-1) ?? 1, CELL_ROW * 4, 4),
    ).toEqual({
      start: windowRows.length - 5,
      end: windowRows.length,
    });
  });

  it("is empty without rows", () => {
    expect(rowWindow([0], 0, 100, 4)).toEqual({ start: 0, end: 0 });
  });
});

describe("moveFocus", () => {
  const rows = buildPickerRows([group("lucide", 10, 10)], 4, "single");

  it("moves by column and exits to the input from the first row", () => {
    expect(moveFocus(rows, 1, "ArrowDown", 2)).toEqual({
      kind: "index",
      index: 5,
    });
    expect(moveFocus(rows, 1, "ArrowUp", 2)).toEqual({ kind: "exit-top" });
  });

  it("clamps to the last item of an incomplete row", () => {
    expect(moveFocus(rows, 7, "ArrowDown", 2)).toEqual({
      kind: "index",
      index: 9,
    });
  });
});

describe("itemKey", () => {
  it("tells apart variants of the same logo", () => {
    const base = { catalogId: "svgl", name: "github" };
    expect(itemKey({ ...base, variant: "light" })).not.toBe(
      itemKey({ ...base, variant: "dark" }),
    );
    expect(itemKey({ ...base, variant: null })).toBe("svgl:github:theme");
  });
});
