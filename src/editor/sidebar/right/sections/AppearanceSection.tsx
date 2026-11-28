import {
  Blend,
  CornerDownLeft,
  CornerDownRight,
  CornerUpLeft,
  CornerUpRight,
  Expand,
  Sliders,
} from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { MIXED } from "../../../bridge/selectors";
import {
  useSelectedKinds,
  useSelectedValue,
} from "../../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../../bridge/useUpdateNodes";
import { hasCornerRadius } from "../../../utils/inspector";
import { NumberInput } from "../../primitives/NumberInput";
import { PropertyRow } from "../../primitives/PropertyRow";
import { PropertySection } from "../../primitives/PropertySection";
import { SelectedNumberInput } from "../fields/SelectedNumberInput";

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
      min={0}
      max={100}
      step={1}
      precision={0}
      onCommit={(percent) => updateSelected({ opacity: percent / 100 })}
    />
  );
}

function CornerRadiusFields() {
  return (
    <>
      <PropertyRow>
        <SelectedNumberInput
          propKey="borderTopLeftRadius"
          label={<CornerUpLeft />}
          aria-label="Top left radius"
          min={0}
          max={MAX_RADIUS}
          step={1}
        />
        <SelectedNumberInput
          propKey="borderTopRightRadius"
          label={<CornerUpRight />}
          aria-label="Top right radius"
          min={0}
          max={MAX_RADIUS}
          step={1}
        />
      </PropertyRow>
      <PropertyRow>
        <SelectedNumberInput
          propKey="borderBottomLeftRadius"
          label={<CornerDownLeft />}
          aria-label="Bottom left radius"
          min={0}
          max={MAX_RADIUS}
          step={1}
        />
        <SelectedNumberInput
          propKey="borderBottomRightRadius"
          label={<CornerDownRight />}
          aria-label="Bottom right radius"
          min={0}
          max={MAX_RADIUS}
          step={1}
        />
      </PropertyRow>
    </>
  );
}

export function AppearanceSection() {
  const updateSelected = useUpdateSelected();

  const kinds = useSelectedKinds();
  const isIndividual = useSelectedValue("isAllBorderRadius") === true;

  const hasRadius = hasCornerRadius(kinds);

  return (
    <PropertySection
      title="Appearance"
      actions={
        hasRadius ? (
          <IconButton
            aria-label="Individual corners"
            size="icon-xs"
            pressed={isIndividual}
            onClick={() => updateSelected({ isAllBorderRadius: !isIndividual })}
          >
            <Sliders />
          </IconButton>
        ) : null
      }
    >
      <PropertyRow>
        <OpacityInput />
        {hasRadius && !isIndividual ? (
          <SelectedNumberInput
            propKey="borderRadius"
            label={<Expand />}
            aria-label="Corner radius"
            min={0}
            max={MAX_RADIUS}
            step={1}
          />
        ) : null}
      </PropertyRow>
      {hasRadius && isIndividual ? <CornerRadiusFields /> : null}
    </PropertySection>
  );
}
