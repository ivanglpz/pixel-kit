import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ProjectCardFrame } from "@/components/dashboard/ProjectCardFrame";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconButton } from "@/components/ui/icon-button";
import { buildGuestProjectHref } from "@/utils/organizationRoutes";
import type { GuestProjectSummary } from "@/editor/guest/utils/guest-projects";

const ITEM_CLASS = "gap-2 text-xs";
const NO_PREVIEW = "";

interface GuestProjectCardProps {
  readonly project: GuestProjectSummary;
  readonly now: Date;
  readonly onRename: (projectId: string, name: string) => void;
  readonly onDelete: (project: GuestProjectSummary) => void;
}

export function GuestProjectCard({
  project,
  now,
  onRename,
  onDelete,
}: GuestProjectCardProps) {
  const t = useTranslations("editor.guest.projects");
  const [isRenaming, setIsRenaming] = useState(false);

  const handleStartRename = () => setIsRenaming(true);
  const handleEndRename = () => setIsRenaming(false);
  const handleRename = (name: string) => onRename(project.id, name);
  const handleDelete = () => onDelete(project);

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div className="group relative min-w-0">
          <ProjectCardFrame
            href={buildGuestProjectHref(project.id)}
            isShallow
            previewUrl={NO_PREVIEW}
            name={project.name}
            displayName={project.name}
            nameLabel={t("nameLabel")}
            updatedAt={new Date(project.updatedAt).toISOString()}
            now={now}
            isRenaming={isRenaming}
            onRename={handleRename}
            onEndRename={handleEndRename}
            onOpen={null}
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <IconButton
                aria-label={t("menu")}
                className="absolute top-2 right-2 bg-panel/80 opacity-0 backdrop-blur-sm group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100 data-[state=open]:opacity-100"
              >
                <MoreHorizontal aria-hidden="true" />
              </IconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem
                className={ITEM_CLASS}
                onSelect={handleStartRename}
              >
                <Pencil aria-hidden="true" />
                {t("rename")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                className={ITEM_CLASS}
                onSelect={handleDelete}
              >
                <Trash2 aria-hidden="true" />
                {t("delete")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-52">
        <ContextMenuItem className={ITEM_CLASS} onSelect={handleStartRename}>
          <Pencil aria-hidden="true" />
          {t("rename")}
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem
          variant="destructive"
          className={ITEM_CLASS}
          onSelect={handleDelete}
        >
          <Trash2 aria-hidden="true" />
          {t("delete")}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
