import {
  useSelectedKinds,
  useSelectedValue,
} from "../../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../../bridge/useUpdateNodes";
import { inspectorSectionsFor } from "../../../utils/inspector";
import { StrokeFields } from "../fields/StrokeFields";

const STROKE_WIDTH_STEP = 0.5;

export function StrokeSection() {
  const updateSelected = useUpdateSelected();

  const kinds = useSelectedKinds();
  const strokeColor = useSelectedValue("strokeColor");
  const strokeWidth = useSelectedValue("strokeWidth");
  const lineCap = useSelectedValue("lineCap");
  const lineJoin = useSelectedValue("lineJoin");
  const dash = useSelectedValue("dash");

  const { strokeDash } = inspectorSectionsFor(kinds);

  return (
    <StrokeFields
      values={{ strokeColor, strokeWidth, lineCap, lineJoin, dash }}
      onChange={updateSelected}
      widthStep={STROKE_WIDTH_STEP}
      hasDash={strokeDash}
      canBindColor
    />
  );
}
