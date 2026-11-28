import { selectDrawConfig, selectTool } from "../bridge/selectors";
import { useCoreActions } from "../bridge/useCoreActions";
import { useCoreSelector } from "../bridge/useCoreSelector";
import { SectionHeader } from "./shape-panel/SectionHeader";
import { ShadowFields } from "./shape-panel/ShadowFields";
import { StrokeFields } from "./shape-panel/StrokeFields";

export function Drawing() {
  const { setDrawConfig } = useCoreActions();

  const tool = useCoreSelector("tool", selectTool);
  const drawConfig = useCoreSelector("tool", selectDrawConfig);

  if (tool !== "DRAW") return null;

  return (
    <div className="flex flex-col gap-3">
      <SectionHeader title="Stroke" />
      <StrokeFields
        values={drawConfig}
        onChange={setDrawConfig}
        widthStep={1}
        hasDash
      />

      <SectionHeader title="Shadow" />
      <ShadowFields values={drawConfig} onChange={setDrawConfig} />
    </div>
  );
}
