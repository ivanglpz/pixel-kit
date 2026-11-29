import { selectDrawConfig } from "../../bridge/selectors";
import { useCoreActions } from "../../bridge/useCoreActions";
import { useCoreSelector } from "../../bridge/useCoreSelector";
import { ShadowFields } from "./fields/ShadowFields";
import { StrokeFields } from "./fields/StrokeFields";

const DRAW_WIDTH_STEP = 1;

export function DrawInspector() {
  const { setDrawConfig } = useCoreActions();

  const drawConfig = useCoreSelector("tool", selectDrawConfig);

  return (
    <>
      <StrokeFields
        values={drawConfig}
        onChange={setDrawConfig}
        widthStep={DRAW_WIDTH_STEP}
        hasDash
        canBindColor={false}
      />
      <ShadowFields values={drawConfig} onChange={setDrawConfig} />
    </>
  );
}
