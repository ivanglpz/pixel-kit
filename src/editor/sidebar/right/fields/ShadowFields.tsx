import { Blend, Droplet } from "lucide-react";
import { MIXED, type MaybeMixed } from "../../../bridge/selectors";
import type { DrawConfig, NodeProps } from "../../../core/types";
import { DEFAULT_PRECISION } from "../../../utils/format-number";
import { ColorInput } from "../../primitives/ColorInput";
import { NumberInput } from "../../primitives/NumberInput";
import { PropertyRow } from "../../primitives/PropertyRow";
import { PropertySection } from "../../primitives/PropertySection";
import { useTranslations } from "next-intl";

type ShadowKey =
  | "shadowColor"
  | "shadowBlur"
  | "shadowOffsetX"
  | "shadowOffsetY"
  | "shadowOpacity";

export type ShadowValues = {
  readonly [Key in ShadowKey]: MaybeMixed<DrawConfig[Key]>;
};

interface ShadowFieldsProps {
  readonly values: ShadowValues;
  readonly onChange: (patch: Partial<NodeProps>) => void;
}

const MAX_BLUR = 9999;

export function ShadowFields(props: ShadowFieldsProps) {
  const t = useTranslations("editor.inspector");
  const { values, onChange } = props;

  return (
    <PropertySection title={t("shadow")}>
      <ColorInput
        aria-label={t("shadowColor")}
        value={values.shadowColor}
        onCommit={(shadowColor) => onChange({ shadowColor })}
      />
      <ShadowOffsetRow {...props} />
      <ShadowBlurRow {...props} />
    </PropertySection>
  );
}

function ShadowOffsetRow({ values, onChange }: ShadowFieldsProps) {
  const t = useTranslations("editor.inspector");

  return (
    <PropertyRow>
      <NumberInput
        aria-label={t("shadowX")}
        label="X"
        value={values.shadowOffsetX}
        min={null}
        max={null}
        step={1}
        precision={DEFAULT_PRECISION}
        unit={null}
        disabledLabel={null}
        onCommit={(shadowOffsetX) => onChange({ shadowOffsetX })}
      />
      <NumberInput
        aria-label={t("shadowY")}
        label="Y"
        value={values.shadowOffsetY}
        min={null}
        max={null}
        step={1}
        precision={DEFAULT_PRECISION}
        unit={null}
        disabledLabel={null}
        onCommit={(shadowOffsetY) => onChange({ shadowOffsetY })}
      />
    </PropertyRow>
  );
}

function ShadowBlurRow({ values, onChange }: ShadowFieldsProps) {
  const t = useTranslations("editor.inspector");
  const { shadowOpacity } = values;

  return (
    <PropertyRow>
      <NumberInput
        aria-label={t("shadowBlur")}
        label={<Droplet />}
        value={values.shadowBlur}
        min={0}
        max={MAX_BLUR}
        step={1}
        precision={DEFAULT_PRECISION}
        unit={null}
        disabledLabel={null}
        onCommit={(shadowBlur) => onChange({ shadowBlur })}
      />
      <NumberInput
        aria-label={t("shadowOpacity")}
        label={<Blend />}
        value={shadowOpacity === MIXED ? MIXED : shadowOpacity * 100}
        min={0}
        max={100}
        step={1}
        precision={0}
        unit="%"
        disabledLabel={null}
        onCommit={(percent) => onChange({ shadowOpacity: percent / 100 })}
      />
    </PropertyRow>
  );
}
