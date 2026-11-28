import { Scaling } from "lucide-react";
import { useSelectedProps } from "../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../bridge/useUpdateNodes";
import { Input } from "../../components/input";
import { constants } from "../../constants/color";
import { fontFamilyOptions, fontWeightOptions } from "../../constants/fonts";
import type { FontWeight } from "../../core/types";
import { NumberField } from "./NumberField";
import { SectionHeader } from "./SectionHeader";
import { commonStyles } from "./styles";

export function TypographySection() {
  const updateSelected = useUpdateSelected();

  const { fontFamily, fontWeight, fontSize, text } = useSelectedProps();

  return (
    <section className={commonStyles.container}>
      <SectionHeader title="Typography" />

      <Input.Container>
        <Input.Select
          value={fontFamily}
          options={fontFamilyOptions}
          onChange={(next: string) => updateSelected({ fontFamily: next })}
        />
      </Input.Container>

      <div className={commonStyles.twoColumnGrid}>
        <Input.Container>
          <Input.Select
            value={fontWeight}
            options={fontWeightOptions}
            onChange={(next: FontWeight) =>
              updateSelected({ fontWeight: next })
            }
          />
        </Input.Container>
        <NumberField
          icon={<Scaling size={constants.icon.size} />}
          value={fontSize}
          onChange={(next) => updateSelected({ fontSize: next })}
          min={4}
          max={180}
          step={4}
        />
      </div>
      <div className="col-[2] row-[3]">
        <Input.Container>
          <Input.TextArea
            rows={5}
            value={text}
            onChange={(next) => updateSelected({ text: next })}
          />
        </Input.Container>
      </div>
    </section>
  );
}
