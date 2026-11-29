import { useCore } from "./CoreContext";
import { selectFontFamilyCommands } from "./selectors";

export function useSetFontFamily(): (family: string) => void {
  const core = useCore();

  return (family) => {
    const commands = selectFontFamilyCommands(core.getSnapshot(), family);
    if (commands.length > 0) core.transaction(commands);
  };
}
