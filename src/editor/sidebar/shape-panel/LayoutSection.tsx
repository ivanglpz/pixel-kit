import {
  ArrowDown,
  ArrowRight,
  Columns,
  CornerRightDown,
  Layout,
} from "lucide-react";
import { useSelectedProps } from "../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../bridge/useUpdateNodes";
import { constants } from "../../constants/color";
import { IconToggleButton } from "./IconToggleButton";
import { LayoutAlignmentGrid } from "./LayoutAlignmentGrid";
import { NumberField } from "./NumberField";
import { PaddingSection } from "./PaddingSection";
import { SectionHeader } from "./SectionHeader";
import { commonStyles } from "./styles";

export function LayoutSection() {
  const updateSelected = useUpdateSelected();

  const { isLayout, flexDirection, flexWrap, gap } = useSelectedProps();

  return (
    <section className={commonStyles.container}>
      <SectionHeader title="Layouts">
        <IconToggleButton
          icon={Layout}
          label="Auto layout"
          isActive={isLayout}
          onClick={() => updateSelected({ isLayout: !isLayout })}
        />
      </SectionHeader>
      {isLayout ? (
        <>
          <div className="flex flex-col gap-1.5">
            <div className={commonStyles.twoColumnGrid}>
              <LayoutAlignmentGrid />
              <section className="flex flex-col gap-3">
                <div className="flex flex-row gap-1">
                  <IconToggleButton
                    icon={ArrowDown}
                    label="Direction: column"
                    isActive={flexDirection === "column"}
                    onClick={() => updateSelected({ flexDirection: "column" })}
                  />
                  <IconToggleButton
                    icon={ArrowRight}
                    label="Direction: row"
                    isActive={flexDirection === "row"}
                    onClick={() => updateSelected({ flexDirection: "row" })}
                  />
                  <IconToggleButton
                    icon={CornerRightDown}
                    label="Wrap"
                    isActive={flexWrap === "wrap"}
                    onClick={() =>
                      updateSelected({
                        flexWrap: flexWrap === "wrap" ? "nowrap" : "wrap",
                      })
                    }
                  />
                </div>

                <NumberField
                  icon={<Columns size={constants.icon.size} />}
                  value={gap}
                  onChange={(nextGap) => updateSelected({ gap: nextGap })}
                  min={0}
                  max={9999}
                  step={1}
                />
              </section>
            </div>
          </div>
          <PaddingSection />
        </>
      ) : null}
    </section>
  );
}
