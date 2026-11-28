import { Type } from "lucide-react";
import { useSelectedValue } from "../../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../../bridge/useUpdateNodes";
import { fontFamilyOptions, fontWeightOptions } from "../../../constants/fonts";
import { PropertyRow } from "../../primitives/PropertyRow";
import { PropertySection } from "../../primitives/PropertySection";
import { SelectInput } from "../../primitives/SelectInput";
import { TextAreaInput } from "../../primitives/TextAreaInput";
import { SelectedNumberInput } from "../fields/SelectedNumberInput";

const TEXT_ROWS = 5;

export function TypographySection() {
  const updateSelected = useUpdateSelected();

  const fontFamily = useSelectedValue("fontFamily");
  const fontWeight = useSelectedValue("fontWeight");
  const text = useSelectedValue("text");

  return (
    <PropertySection title="Typography">
      <SelectInput
        aria-label="Font family"
        value={fontFamily}
        options={fontFamilyOptions}
        onChange={(next) => updateSelected({ fontFamily: next })}
      />
      <PropertyRow>
        <SelectInput
          aria-label="Font weight"
          value={fontWeight}
          options={fontWeightOptions}
          onChange={(next) => updateSelected({ fontWeight: next })}
        />
        <SelectedNumberInput
          propKey="fontSize"
          label={<Type />}
          aria-label="Font size"
          min={4}
          max={180}
          step={1}
          precision={0}
        />
      </PropertyRow>
      <TextAreaInput
        aria-label="Text"
        value={text}
        rows={TEXT_ROWS}
        onCommit={(next) => updateSelected({ text: next })}
      />
    </PropertySection>
  );
}
