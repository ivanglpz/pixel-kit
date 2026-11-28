import { selectCurrentPageId, selectPageColor } from "../../bridge/selectors";
import { useCoreSelector } from "../../bridge/useCoreSelector";
import { useDispatch } from "../../bridge/useDispatch";
import { ColorInput } from "../primitives/ColorInput";
import { PropertySection } from "../primitives/PropertySection";

export function PageInspector() {
  const dispatch = useDispatch();

  const pageId = useCoreSelector("doc", selectCurrentPageId);
  const color = useCoreSelector("doc", selectPageColor);

  if (pageId === null || color === null) return null;

  const handleChange = (nextColor: string) => {
    dispatch({ kind: "setPageColor", pageId, color: nextColor });
  };

  return (
    <PropertySection title="Canvas">
      <ColorInput
        aria-label="Canvas color"
        value={color}
        onCommit={handleChange}
      />
    </PropertySection>
  );
}
