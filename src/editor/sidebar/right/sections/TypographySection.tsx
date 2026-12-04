import { Type } from "lucide-react";
import { MIXED } from "../../../bridge/selectors";
import {
  useSelectedFontFamilies,
  useSelectedValue,
} from "../../../bridge/useSelectedProps";
import { useSelectedBinding } from "../../../bridge/useSelectedBindings";
import { useHasInstanceChildSelected } from "../../../bridge/component-panel";
import { useUpdateSelected } from "../../../bridge/useUpdateNodes";
import { LockedFields } from "../fields/LockedFields";
import { fontWeightSelect } from "../../../constants/fonts";
import { PropertyRow } from "../../primitives/PropertyRow";
import { PropertySection } from "../../primitives/PropertySection";
import { SelectInput } from "../../primitives/SelectInput";
import { TextAreaInput } from "../../primitives/TextAreaInput";
import { FontPickerPopover } from "../dialogs/FontPickerPopover";
import { ApplyVariableButton } from "../fields/ApplyVariableButton";
import { SelectedNumberInput } from "../fields/SelectedNumberInput";
import { VariableChip } from "../fields/VariableChip";
import { useTranslations } from "next-intl";

const TEXT_ROWS = 5;
const TEXT_STYLE_TARGETS = ["textStyle"] as const;

function TextStyleFields() {
  const t = useTranslations("editor.inspector");
  const updateSelected = useUpdateSelected();

  const fontFamilies = useSelectedFontFamilies();
  const fontWeight = useSelectedValue("fontWeight");

  const weightSelect = fontWeightSelect(
    fontFamilies,
    fontWeight === MIXED ? null : fontWeight,
  );

  return (
    <>
      <FontPickerPopover />
      <PropertyRow>
        <SelectInput
          aria-label={t("fontWeight")}
          value={weightSelect.value === null ? MIXED : weightSelect.value}
          options={weightSelect.options}
          disabled={weightSelect.isDisabled}
          onChange={(next) => updateSelected({ fontWeight: next })}
        />
        <SelectedNumberInput
          propKey="fontSize"
          label={<Type />}
          aria-label={t("fontSize")}
          min={4}
          max={180}
          step={1}
          precision={0}
          unit="px"
        />
      </PropertyRow>
    </>
  );
}

export function TypographySection() {
  const t = useTranslations("editor.inspector");
  const updateSelected = useUpdateSelected();

  const text = useSelectedValue("text");
  const textStyleId = useSelectedBinding("textStyle");
  const isLocked = useHasInstanceChildSelected();

  return (
    <PropertySection
      title={t("typography")}
      actions={<ApplyVariableButton targets={TEXT_STYLE_TARGETS} />}
    >
      <LockedFields locked={isLocked}>
        {typeof textStyleId === "string" ? (
          <VariableChip prop="textStyle" variableId={textStyleId} />
        ) : (
          <TextStyleFields />
        )}
      </LockedFields>
      <TextAreaInput
        aria-label={t("text")}
        value={text}
        rows={TEXT_ROWS}
        onCommit={(next) => updateSelected({ text: next })}
      />
    </PropertySection>
  );
}
