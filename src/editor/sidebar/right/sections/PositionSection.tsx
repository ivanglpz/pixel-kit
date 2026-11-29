import { RotateCw } from "lucide-react";
import {
  useCanRotateSelected,
  useSelectedLiveBound,
} from "../../../bridge/useSelectedProps";
import { useRotateSelected } from "../../../bridge/useUpdateNodes";
import { DEFAULT_PRECISION } from "../../../utils/format-number";
import { NumberInput } from "../../primitives/NumberInput";
import { PropertyRow } from "../../primitives/PropertyRow";
import { PropertySection } from "../../primitives/PropertySection";
import { LiveBoundInput } from "../fields/LiveBoundInput";

function RotationInput() {
  const rotateSelected = useRotateSelected();

  const rotation = useSelectedLiveBound("rotation");
  const canRotate = useCanRotateSelected();

  return (
    <NumberInput
      aria-label="Rotation"
      label={<RotateCw />}
      value={rotation}
      min={null}
      max={null}
      step={1}
      precision={DEFAULT_PRECISION}
      unit="°"
      disabledLabel={canRotate ? null : "—"}
      onCommit={rotateSelected}
    />
  );
}

export function PositionSection() {
  return (
    <PropertySection title="Position">
      <PropertyRow>
        <LiveBoundInput
          bound="x"
          label="X"
          aria-label="X position"
          isFilled={false}
        />
        <LiveBoundInput
          bound="y"
          label="Y"
          aria-label="Y position"
          isFilled={false}
        />
      </PropertyRow>
      <PropertyRow>
        <RotationInput />
      </PropertyRow>
    </PropertySection>
  );
}
