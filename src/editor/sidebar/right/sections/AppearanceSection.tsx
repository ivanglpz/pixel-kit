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
import { NumberInput } from "../../primitives/NumberInput";
import { PropertyRow } from "../../primitives/PropertyRow";
import { PropertySection } from "../../primitives/PropertySection";
import { ApplyVariableButton } from "../fields/ApplyVariableButton";
import { SideValuesField } from "../fields/SideValuesField";
import { useTranslations } from "next-intl";

const MAX_RADIUS = 9999;

function OpacityInput() {
  const t = useTranslations("editor.inspector");
  const updateSelected = useUpdateSelected();

  const opacity = useSelectedValue("opacity");

  return (
    <NumberInput
      aria-label={t("opacity")}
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
  },
  {
    propKey: "borderTopRightRadius",
    label: <CornerUpRight />,
  },
  {
    propKey: "borderBottomLeftRadius",
    label: <CornerDownLeft />,
  },
  {
    propKey: "borderBottomRightRadius",
    label: <CornerDownRight />,
  },
] as const;

const RADIUS_UNIFORM = {
  propKey: "borderRadius",
  label: <Expand />,
} as const;

export function AppearanceSection() {
  const t = useTranslations("editor.inspector");
  const kinds = useSelectedKinds();
  const isIndividual = useSelectedValue("isAllBorderRadius") === true;

  const hasRadius = hasCornerRadius(kinds);
  const radiusTargets = isIndividual
    ? RADIUS_SIDES.map((side) => side.propKey)
    : [RADIUS_UNIFORM.propKey];

  return (
    <PropertySection
      title={t("appearance")}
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
          modeLabel={t("individualCorners")}
          uniform={RADIUS_UNIFORM}
          sides={RADIUS_SIDES}
          min={0}
          max={MAX_RADIUS}
        />
      ) : null}
    </PropertySection>
  );
}
