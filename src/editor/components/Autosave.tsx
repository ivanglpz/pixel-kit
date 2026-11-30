import { useAutosave } from "@/editor/hooks/project/useAutosave";
import { useExternalChanges } from "@/editor/hooks/project/useExternalChanges";
import { useSaveChanges } from "@/editor/hooks/project/useSaveChanges";
import { ExternalChangeDialog } from "./ExternalChangeDialog";

export function Autosave() {
  const saveChanges = useSaveChanges();
  const external = useExternalChanges(saveChanges);
  useAutosave(saveChanges, external.isPaused);

  return <ExternalChangeDialog {...external.dialog} />;
}
