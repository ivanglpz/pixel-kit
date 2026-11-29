import { MoveHorizontal, MoveVertical } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { useSelectedValue } from "../../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../../bridge/useUpdateNodes";
import { PropertyRow } from "../../primitives/PropertyRow";
import { PropertySection } from "../../primitives/PropertySection";
import { LiveBoundInput } from "../fields/LiveBoundInput";

type FillContainerKey = "fillContainerWidth" | "fillContainerHeight";

interface FillContainerToggleProps {
  propKey: FillContainerKey;
  label: string;
}

function FillContainerToggle({ propKey, label }: FillContainerToggleProps) {
  const updateSelected = useUpdateSelected();

  const isFilled = useSelectedValue(propKey);

  return (
    <IconButton
      aria-label={label}
      size="icon-xs"
      pressed={isFilled === true}
      onClick={() => updateSelected({ [propKey]: isFilled !== true })}
    >
      {propKey === "fillContainerWidth" ? <MoveHorizontal /> : <MoveVertical />}
    </IconButton>
  );
}

export function DimensionsSection() {
  const isWidthFilled = useSelectedValue("fillContainerWidth") === true;
  const isHeightFilled = useSelectedValue("fillContainerHeight") === true;

  return (
    <PropertySection
      title="Dimensions"
      actions={
        <>
          <FillContainerToggle
            propKey="fillContainerWidth"
            label="Fill container width"
          />
          <FillContainerToggle
            propKey="fillContainerHeight"
            label="Fill container height"
          />
        </>
      }
    >
      <PropertyRow>
        <LiveBoundInput
          bound="width"
          label="W"
          aria-label="Width"
          isFilled={isWidthFilled}
        />
        <LiveBoundInput
          bound="height"
          label="H"
          aria-label="Height"
          isFilled={isHeightFilled}
        />
      </PropertyRow>
    </PropertySection>
  );
}
