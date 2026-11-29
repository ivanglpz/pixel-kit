import {
  Blend,
  CornerDownLeft,
  CornerDownRight,
  CornerUpLeft,
  CornerUpRight,
  Expand,
} from "lucide-react";
import { MIXED } from "../../../bridge/selectors";
import {
  useSelectedKinds,
  useSelectedValue,
} from "../../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../../bridge/useUpdateNodes";
import { hasCornerRadius } from "../../../utils/inspector";
import { fieldBindTargets } from "../../../utils/variables";
import { NumberInput } from "../../primitives/NumberInput";
import { PropertyRow } from "../../primitives/PropertyRow";
import { PropertySection } from "../../primitives/PropertySection";
import { ApplyVariableButton } from "../fields/ApplyVariableButton";
import { SideValuesField } from "../fields/SideValuesField";

const MAX_RADIUS = 9999;

function OpacityInput() {
  const updateSelected = useUpdateSelected();

  const opacity = useSelectedValue("opacity");

  return (
    <NumberInput
      aria-label="Opacity"
      label={<Blend />}
      value={opacity === MIXED ? MIXED : opacity * 100}
      unit="%"
      disabledLabel={null}
      min={0}
      max={100}
      step={1}
      precision={0}
      onCommit={(percent) => updateSelected({ opacity: percent / 100 })}
    />
  );
}

const RADIUS_SIDES = [
  {
    propKey: "borderTopLeftRadius",
    label: <CornerUpLeft />,
    ariaLabel: "Top left radius",
  },
  {
    propKey: "borderTopRightRadius",
    label: <CornerUpRight />,
    ariaLabel: "Top right radius",
  },
  {
    propKey: "borderBottomLeftRadius",
    label: <CornerDownLeft />,
    ariaLabel: "Bottom left radius",
  },
  {
    propKey: "borderBottomRightRadius",
    label: <CornerDownRight />,
    ariaLabel: "Bottom right radius",
  },
] as const;

const RADIUS_UNIFORM = {
  propKey: "borderRadius",
  label: <Expand />,
  ariaLabel: "Corner radius",
} as const;

export function AppearanceSection() {
  const kinds = useSelectedKinds();
  const isIndividual = useSelectedValue("isAllBorderRadius") === true;

  const hasRadius = hasCornerRadius(kinds);
  const radiusTargets = fieldBindTargets(
    isIndividual ? RADIUS_SIDES : [RADIUS_UNIFORM],
  );

  return (
    <PropertySection
      title="Appearance"
      actions={
        hasRadius ? <ApplyVariableButton targets={radiusTargets} /> : null
      }
    >
      <PropertyRow>
        <OpacityInput />
      </PropertyRow>
      {hasRadius ? (
        <SideValuesField
          modeKey="isAllBorderRadius"
          modeLabel="Individual corners"
          uniform={RADIUS_UNIFORM}
          sides={RADIUS_SIDES}
          min={0}
          max={MAX_RADIUS}
        />
      ) : null}
    </PropertySection>
  );
}
