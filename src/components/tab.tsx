import { Button } from "@/components/ui/button";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { Input as InputShadcn } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/editor/components/input";
import { ICON_MODES_TABS } from "@/editor/icons/mode";
import { IPROJECT } from "@/editor/states/projects";
import { START_TIMER_ATOM } from "@/editor/states/timer";
import { copyToClipboard } from "@/utils/clipboard";
import { cn } from "@/lib/utils";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { Clipboard, X } from "lucide-react";
import { useMemo, useState } from "react";
type TabProps = {
  project: IPROJECT;
  onClick: VoidFunction;
  onDelete: VoidFunction;
  isSelected: boolean;
};

export const Tab = ({ project, onClick, onDelete, isSelected }: TabProps) => {
  const [text, setText] = useAtom(project.name);
  const mode = useAtomValue(project.MODE_ATOM);
  const [isPublic, setIsPublic] = useAtom(project.ISPUBLIC);
  const [show, setShow] = useState(false);
  const START = useSetAtom(START_TIMER_ATOM);
  const URL = useMemo(
    () => `${window.location.origin}/project/${project.ID}`,
    [project.ID],
  );
  return (
    <ContextMenu>
      <ContextMenuTrigger className="h-full">
        <div
          className={cn(
            "grid grid-cols-[20px_1fr_20px] gap-1.5 content-center items-center h-full w-50 p-1 rounded-[6px] cursor-pointer",
            isSelected ? "dark:bg-gray-700" : "dark:bg-transparent",
            isSelected ? "bg-gray-150" : "bg-transparent",
          )}
          onClick={onClick}
          onMouseLeave={() => {
            setShow(false);
          }}
          onDoubleClick={() => {
            setShow(true);
          }}
        >
          <div className="flex-1 flex justify-center items-center">
            {ICON_MODES_TABS[mode]}
          </div>
          {show ? (
            <Input.withPause>
              <Input.Text
                value={text}
                onChange={(e) => {
                  setText(e);
                  START();
                }}
                style={{
                  width: "auto",
                  border: "none",
                  backgroundColor: "transparent",
                  color: "text",
                  paddingLeft: "0px",
                  padding: "sm",
                  height: "15px",
                  borderRadius: "0px",
                  fontSize: "x-small",
                }}
              />
            </Input.withPause>
          ) : (
            <span className="text-[length:x-small] text-left line-clamp-1 break-all">
              {text}
            </span>
          )}

          <div className="flex">
            <button
              className="flex justify-center items-center flex-1"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent className="p-3 flex flex-col w-[260px] h-auto text-[12px] gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-[length:small] font-semibold">Name</p>
          <Input.withPause>
            <InputShadcn
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                START();
              }}
            />
          </Input.withPause>
        </div>
        <div className="flex flex-row justify-between items-center">
          <p className="text-[length:small] font-semibold">Public</p>
          <Switch
            checked={isPublic}
            onCheckedChange={() => {
              setIsPublic(!isPublic);
              START();
            }}
          />
        </div>
        {isPublic ? (
          <div className="flex flex-col gap-1">
            <p className="text-[length:small] font-semibold">URL</p>
            <div className="flex flex-row gap-2">
              <Input.withPause>
                <InputShadcn
                  value={`${window.location.host}/project/${project?.ID}`}
                />
              </Input.withPause>
              <Button
                variant={"default"}
                className="w-10 flex items-center justify-center cursor-pointer"
                onClick={() => {
                  copyToClipboard({ text: URL });
                }}
              >
                <Clipboard size={14} />
              </Button>
            </div>
          </div>
        ) : null}
      </ContextMenuContent>
    </ContextMenu>
  );
};
