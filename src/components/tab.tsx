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
import { useProject } from "@/editor/hooks/useProject";
import { useUpdateProject } from "@/editor/hooks/useUpdateProject";
import type { TabsProps } from "@/stores/tabs";
import { copyToClipboard } from "@/utils/clipboard";
import { cn } from "@/lib/utils";
import { Clipboard, X } from "lucide-react";
import { useState } from "react";
type TabProps = {
  tab: TabsProps;
  onClick: VoidFunction;
  onDelete: VoidFunction;
  isSelected: boolean;
};

export const Tab = ({ tab, onClick, onDelete, isSelected }: TabProps) => {
  const updateProject = useUpdateProject();

  const [draftName, setDraftName] = useState<string | null>(null);
  const [show, setShow] = useState(false);

  const { data: project } = useProject(tab._id);

  const summary = project?.summary ?? null;
  const name = draftName ?? summary?.name ?? "";
  const isPublic = summary?.isPublic ?? tab.isPublic;
  const url = `${window.location.origin}/project/${tab._id}`;

  const handleCommitName = () => {
    if (draftName !== null && draftName !== "" && draftName !== summary?.name) {
      updateProject.mutate({ _id: tab._id, name: draftName, isPublic });
    }
    setDraftName(null);
  };

  const handleTogglePublic = () => {
    updateProject.mutate({ _id: tab._id, name, isPublic: !isPublic });
  };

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
            handleCommitName();
          }}
          onDoubleClick={() => {
            setShow(true);
          }}
        >
          <div className="flex-1 flex justify-center items-center">
            {ICON_MODES_TABS[tab.mode]}
          </div>
          {show ? (
            <Input.Text
              value={name}
              onChange={setDraftName}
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
          ) : (
            <span className="text-[length:x-small] text-left line-clamp-1 break-all">
              {name}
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
          <InputShadcn
            value={name}
            onChange={(e) => setDraftName(e.target.value)}
            onBlur={handleCommitName}
          />
        </div>
        <div className="flex flex-row justify-between items-center">
          <p className="text-[length:small] font-semibold">Public</p>
          <Switch checked={isPublic} onCheckedChange={handleTogglePublic} />
        </div>
        {isPublic ? (
          <div className="flex flex-col gap-1">
            <p className="text-[length:small] font-semibold">URL</p>
            <div className="flex flex-row gap-2">
              <InputShadcn
                value={`${window.location.host}/project/${tab._id}`}
              />
              <Button
                variant={"default"}
                className="w-10 flex items-center justify-center cursor-pointer"
                onClick={() => {
                  copyToClipboard({ text: url });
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
