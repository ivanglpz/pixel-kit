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
import { useTranslations } from "next-intl";

function RotationInput() {
  const t = useTranslations("editor.inspector");
  const rotateSelected = useRotateSelected();

  const rotation = useSelectedLiveBound("rotation");
  const canRotate = useCanRotateSelected();

  return (
    <NumberInput
      aria-label={t("rotation")}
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
  const t = useTranslations("editor.inspector");
  return (
    <PropertySection title={t("position")}>
      <PropertyRow>
        <LiveBoundInput
          bound="x"
          label="X"
          aria-label={t("xPosition")}
          isFilled={false}
        />
        <LiveBoundInput
          bound="y"
          label="Y"
          aria-label={t("yPosition")}
          isFilled={false}
        />
      </PropertyRow>
      <PropertyRow>
        <RotationInput />
      </PropertyRow>
    </PropertySection>
  );
}
