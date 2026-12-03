import { MoveHorizontal, MoveVertical } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { useSelectedValue } from "../../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../../bridge/useUpdateNodes";
import { PropertyRow } from "../../primitives/PropertyRow";
import { PropertySection } from "../../primitives/PropertySection";
import { LiveBoundInput } from "../fields/LiveBoundInput";
import { useTranslations } from "next-intl";

type FillContainerKey = "fillContainerWidth" | "fillContainerHeight";

interface FillContainerToggleProps {
  readonly propKey: FillContainerKey;
  readonly label: string;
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
  const t = useTranslations("editor.inspector");
  const isWidthFilled = useSelectedValue("fillContainerWidth") === true;
  const isHeightFilled = useSelectedValue("fillContainerHeight") === true;

  return (
    <PropertySection
      title={t("dimensions")}
      actions={
        <>
          <FillContainerToggle
            propKey="fillContainerWidth"
            label={t("fillWidth")}
          />
          <FillContainerToggle
            propKey="fillContainerHeight"
            label={t("fillHeight")}
          />
        </>
      }
    >
      <PropertyRow>
        <LiveBoundInput
          bound="width"
          label="W"
          aria-label={t("width")}
          isFilled={isWidthFilled}
        />
        <LiveBoundInput
          bound="height"
          label="H"
          aria-label={t("height")}
          isFilled={isHeightFilled}
        />
      </PropertyRow>
    </PropertySection>
  );
}
