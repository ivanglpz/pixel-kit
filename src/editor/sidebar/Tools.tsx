import { cn } from "@/lib/utils";
import { selectTool } from "../bridge/selectors";
import { useCoreActions } from "../bridge/useCoreActions";
import { useCoreSelector } from "../bridge/useCoreSelector";
import { TOOL_BUTTONS } from "../constants/tools";

export function Tools() {
  const { setTool } = useCoreActions();

  const activeTool = useCoreSelector("tool", selectTool);

  return (
    <section className="flex flex-row items-center justify-center absolute gap-1.5 left-[-1px] -top-0.5 bg-bg p-1.5 rounded-tr-[8px] rounded-br-[8px] border-[1.5px] border-solid z-10 border-line">
      <div className="flex flex-col gap-3 items-center">
        {TOOL_BUTTONS.map((button) => (
          <button
            key={`sidebar-methods-key-${button.tool}`}
            className={cn(
              "rounded-[6px] w-7.5 h-7.5 flex justify-center items-center cursor-pointer relative",
              button.tool === activeTool
                ? "bg-brand tool-stroke-active"
                : "bg-transparent",
            )}
            onClick={() => setTool(button.tool)}
          >
            {button.icon}
          </button>
        ))}
      </div>
    </section>
  );
}
