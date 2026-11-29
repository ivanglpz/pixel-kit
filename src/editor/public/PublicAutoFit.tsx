import { useCanvasZoom } from "../bridge/useCanvasZoom";
import { useFitContentOnPageChange } from "../hooks/useFitContentOnPageChange";

export function PublicAutoFit() {
  const { fit } = useCanvasZoom();

  useFitContentOnPageChange(fit);

  return null;
}
