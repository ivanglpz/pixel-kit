import {
  useSelectedCount,
  useSelectedX,
  useSelectedY,
} from "../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../bridge/useUpdateNodes";
import { AxisLabel } from "./AxisLabel";
import { NumberField } from "./NumberField";
import { commonStyles } from "./styles";

export function PositionSection() {
  const updateSelected = useUpdateSelected();

  const x = useSelectedX();
  const y = useSelectedY();
  const count = useSelectedCount();

  return (
    <section className={commonStyles.container}>
      <div className="flex flex-row justify-between items-center">
        <p
          className={commonStyles.sectionTitle}
        >{`[${count}] Shap${count > 1 ? "es" : "e"} `}</p>
      </div>

      <div className={commonStyles.twoColumnGrid}>
        <NumberField
          icon={<AxisLabel text="X" />}
          value={x}
          onChange={(nextX) => updateSelected({ x: nextX })}
          step={1}
        />
        <NumberField
          icon={<AxisLabel text="Y" />}
          value={y}
          onChange={(nextY) => updateSelected({ y: nextY })}
          step={1}
        />
      </div>
    </section>
  );
}
