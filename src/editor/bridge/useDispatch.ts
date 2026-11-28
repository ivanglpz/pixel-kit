import type { EditorCore } from "../core/session";
import { useCore } from "./CoreContext";

export function useDispatch(): EditorCore["dispatch"] {
  return useCore().dispatch;
}
