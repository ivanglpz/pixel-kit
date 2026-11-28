import { useSelectedProps } from "../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../bridge/useUpdateNodes";
import { constants } from "../../constants/color";
import type { AlignItems, JustifyContent } from "../../core/types";

const JUSTIFY_CONTENT_VALUES: readonly JustifyContent[] = [
  "flex-start",
  "center",
  "flex-end",
];
const ALIGN_ITEMS_VALUES: readonly AlignItems[] = [
  "flex-start",
  "center",
  "flex-end",
];
const CELL_INDEXES = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

export function LayoutAlignmentGrid() {
  const updateSelected = useUpdateSelected();

  const { flexDirection, justifyContent, alignItems } = useSelectedProps();

  const isRow = flexDirection === "row";

  const resolveCell = (row: number, col: number) => ({
    justify: JUSTIFY_CONTENT_VALUES[isRow ? col : row],
    align: ALIGN_ITEMS_VALUES[isRow ? row : col],
  });

  const isSpaceBetweenActive = (row: number, col: number) =>
    justifyContent === "space-between" &&
    resolveCell(row, col).align === alignItems;

  const isCellSelected = (row: number, col: number) => {
    const { justify, align } = resolveCell(row, col);
    return justifyContent === justify && alignItems === align;
  };

  const handleCellClick = (row: number, col: number) => {
    const { justify, align } = resolveCell(row, col);
    updateSelected({ justifyContent: justify, alignItems: align });
  };

  const handleCellDoubleClick = (row: number, col: number) => {
    updateSelected({
      justifyContent: "space-between",
      alignItems: resolveCell(row, col).align,
    });
  };

  return (
    <div className="grid grid-cols-[repeat(3,_1fr)] grid-rows-[repeat(3,_1fr)] gap-1 aspect-square border border-solid rounded-[6px] p-1.5 dark:border-gray-700 dark:bg-gray-800 bg-gray-100 border-gray-200">
      {CELL_INDEXES.map((index) => {
        const row = Math.floor(index / 3);
        const col = index % 3;
        const isActive =
          isSpaceBetweenActive(row, col) || isCellSelected(row, col);
        return (
          <button
            key={`grid-${row}-${col}`}
            onClick={() => handleCellClick(row, col)}
            onDoubleClick={() => handleCellDoubleClick(row, col)}
            className="rounded-[4px] border border-solid cursor-pointer aspect-square [transition:all_0.2s_ease] dark:border-gray-600 dark:bg-gray-800 bg-gray-100 border-gray-200"
            style={{
              backgroundColor: isActive
                ? constants.theme.colors.primary
                : "transparent",
            }}
          />
        );
      })}
    </div>
  );
}
