import { cn } from "@/lib/utils";
import { MIXED } from "../../../bridge/selectors";
import { useSelectedValue } from "../../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../../bridge/useUpdateNodes";
import {
  alignmentCellKey,
  isAlignmentCellActive,
  resolveAlignmentCell,
} from "../../../utils/layout-alignment";
import { useTranslations } from "next-intl";

const CELL_INDEXES = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

export function LayoutAlignmentGrid() {
  const t = useTranslations("editor.inspector");
  const updateSelected = useUpdateSelected();

  const flexDirection = useSelectedValue("flexDirection");
  const justifyContent = useSelectedValue("justifyContent");
  const alignItems = useSelectedValue("alignItems");

  const alignment = {
    flexDirection: flexDirection === MIXED ? "column" : flexDirection,
    justifyContent: justifyContent === MIXED ? null : justifyContent,
    alignItems: alignItems === MIXED ? null : alignItems,
  } as const;

  const handleCellClick = (row: number, col: number) => {
    const { justify, align } = resolveAlignmentCell(
      alignment.flexDirection,
      row,
      col,
    );
    updateSelected({ justifyContent: justify, alignItems: align });
  };

  const handleCellDoubleClick = (row: number, col: number) => {
    const { align } = resolveAlignmentCell(alignment.flexDirection, row, col);
    updateSelected({ justifyContent: "space-between", alignItems: align });
  };

  return (
    <div
      role="group"
      aria-label={t("alignment")}
      className="grid size-16 grid-cols-3 grid-rows-3 place-items-center rounded-md bg-field p-0.5"
    >
      {CELL_INDEXES.map((index) => {
        const row = Math.floor(index / 3);
        const col = index % 3;
        const isActive = isAlignmentCellActive(alignment, row, col);
        return (
          <button
            key={index}
            type="button"
            aria-label={t(`align.${alignmentCellKey(row, col)}`)}
            aria-pressed={isActive}
            onClick={() => handleCellClick(row, col)}
            onDoubleClick={() => handleCellDoubleClick(row, col)}
            className="group flex size-5 items-center justify-center rounded-[4px] outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
          >
            <span
              aria-hidden="true"
              className={cn(
                "size-1.5 rounded-full transition-colors duration-100 motion-reduce:transition-none",
                isActive ? "bg-brand" : "bg-faint group-hover:bg-subtle",
              )}
            />
          </button>
        );
      })}
    </div>
  );
}
