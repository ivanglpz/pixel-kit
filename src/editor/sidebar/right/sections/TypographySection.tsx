import { Type } from "lucide-react";
import { MIXED } from "../../../bridge/selectors";
import {
  useSelectedFontFamilies,
  useSelectedValue,
} from "../../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../../bridge/useUpdateNodes";
import { fontWeightSelect } from "../../../constants/fonts";
import { PropertyRow } from "../../primitives/PropertyRow";
import { PropertySection } from "../../primitives/PropertySection";
import { SelectInput } from "../../primitives/SelectInput";
import { TextAreaInput } from "../../primitives/TextAreaInput";
import { FontPickerPopover } from "../dialogs/FontPickerPopover";
import { SelectedNumberInput } from "../fields/SelectedNumberInput";

const TEXT_ROWS = 5;

export function TypographySection() {
  const updateSelected = useUpdateSelected();

  const fontFamilies = useSelectedFontFamilies();
  const fontWeight = useSelectedValue("fontWeight");
  const text = useSelectedValue("text");

  const weightSelect = fontWeightSelect(
    fontFamilies,
    fontWeight === MIXED ? null : fontWeight,
  );

  return (
    <PropertySection title="Typography">
      <FontPickerPopover />
      <PropertyRow>
        <SelectInput
          aria-label="Font weight"
          value={weightSelect.value === null ? MIXED : weightSelect.value}
          options={weightSelect.options}
          disabled={weightSelect.isDisabled}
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
