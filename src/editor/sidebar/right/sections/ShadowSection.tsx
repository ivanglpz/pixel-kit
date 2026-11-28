import { useSelectedValue } from "../../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../../bridge/useUpdateNodes";
import { ShadowFields } from "../fields/ShadowFields";

export function ShadowSection() {
  const updateSelected = useUpdateSelected();

  const shadowColor = useSelectedValue("shadowColor");
  const shadowBlur = useSelectedValue("shadowBlur");
  const shadowOffsetX = useSelectedValue("shadowOffsetX");
  const shadowOffsetY = useSelectedValue("shadowOffsetY");
  const shadowOpacity = useSelectedValue("shadowOpacity");

  return (
    <ShadowFields
      values={{
        shadowColor,
        shadowBlur,
        shadowOffsetX,
        shadowOffsetY,
        shadowOpacity,
      }}
      onChange={updateSelected}
    />
  );
}
