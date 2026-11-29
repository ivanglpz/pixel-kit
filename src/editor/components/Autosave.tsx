import { useAutosave } from "../hooks/useAutosave";
import { useExternalChanges } from "../hooks/useExternalChanges";
import { useSaveChanges } from "../hooks/useSaveChanges";
import { ExternalChangeDialog } from "./ExternalChangeDialog";

export function Autosave() {
  const saveChanges = useSaveChanges();
  const external = useExternalChanges(saveChanges);
  useAutosave(saveChanges, external.isPaused);

  return <ExternalChangeDialog {...external.dialog} />;
}
