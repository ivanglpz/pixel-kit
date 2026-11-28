import { MoveHorizontal, MoveVertical } from "lucide-react";
import {
  useSelectedHeight,
  useSelectedProps,
  useSelectedWidth,
} from "../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../bridge/useUpdateNodes";
import { AxisLabel } from "./AxisLabel";
import { IconToggleButton } from "./IconToggleButton";
import { NumberField } from "./NumberField";
import { commonStyles } from "./styles";

export function DimensionsSection() {
  const updateSelected = useUpdateSelected();

  const { fillContainerWidth, fillContainerHeight } = useSelectedProps();
  const width = useSelectedWidth();
  const height = useSelectedHeight();

  return (
    <section className={commonStyles.container}>
      <header className="flex flex-row justify-between items-center">
        <p className={commonStyles.sectionTitle}>Dimensions</p>

        <div className="flex flex-row gap-2">
          <IconToggleButton
            icon={MoveHorizontal}
            isActive={fillContainerWidth}
            onClick={() =>
              updateSelected({ fillContainerWidth: !fillContainerWidth })
            }
          />
          <IconToggleButton
            icon={MoveVertical}
            isActive={fillContainerHeight}
            onClick={() =>
              updateSelected({ fillContainerHeight: !fillContainerHeight })
            }
          />
        </div>
      </header>

      <div className={commonStyles.twoColumnGrid}>
        <NumberField
          icon={<AxisLabel text="W" />}
          value={width}
          onChange={(nextWidth) => updateSelected({ width: nextWidth })}
          step={1}
        />
        <NumberField
          icon={<AxisLabel text="H" />}
          value={height}
          onChange={(nextHeight) => updateSelected({ height: nextHeight })}
          step={1}
        />
      </div>
    </section>
  );
}
