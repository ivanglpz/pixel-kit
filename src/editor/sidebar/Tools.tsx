import TOOL_ATOM, { IKeyTool } from "@/editor/states/tool";
import { cn } from "@/lib/utils";
import { useAtom, useSetAtom } from "jotai";
import { useConfiguration } from "../hooks/useConfiguration";
import { EVENT_ATOM, IStageEvents } from "../states/event";

export const Tools = () => {
  const [tool, setTool] = useAtom(TOOL_ATOM);

  const { config } = useConfiguration();
  const setEventStage = useSetAtom(EVENT_ATOM);
  return (
    <section className="flex flex-row items-center justify-center absolute gap-1.5 left-[-1px] -top-0.5 bg-bg p-1.5 rounded-tr-[8px] rounded-br-[8px] border-[1.5px] border-solid z-10 border-line">
      <div className="flex flex-col gap-3 items-center">
        {config.tools?.map((item) => {
          const isSelected = item?.keyMethod === tool;

          return (
            <button
              key={`sidebar-methods-key-${item.keyMethod}`}
              className={cn(
                "rounded-[6px] w-7.5 h-7.5 flex justify-center items-center cursor-pointer relative",
                isSelected ? "bg-brand tool-stroke-active" : "bg-transparent",
              )}
              onClick={() => {
                setTool(item.keyMethod as IKeyTool);
                setEventStage(item.eventStage as IStageEvents);
              }}
            >
              {item?.icon}
            </button>
          );
        })}
      </div>
    </section>
  );
};
