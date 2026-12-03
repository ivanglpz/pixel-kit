import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ProjectCardFrame } from "@/components/ProjectCardFrame";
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
import { buildGuestProjectHref } from "@/config/routes";
import type { GuestProjectSummary } from "@/editor/guest/utils/guest-projects";

const ITEM_CLASS = "gap-2 text-xs";
const NO_PREVIEW = "";

interface GuestProjectCardProps {
  readonly project: GuestProjectSummary;
  readonly now: Date;
  readonly onRename: (projectId: string, name: string) => void;
  readonly onDelete: (project: GuestProjectSummary) => void;
}

interface CardActionsProps {
  readonly onStartRename: () => void;
  readonly onDelete: () => void;
}

function CardDropdown({ onStartRename, onDelete }: CardActionsProps) {
  const t = useTranslations("editor.guest.projects");

  return (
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
        <DropdownMenuItem className={ITEM_CLASS} onSelect={onStartRename}>
          <Pencil aria-hidden="true" />
          {t("rename")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          className={ITEM_CLASS}
          onSelect={onDelete}
        >
          <Trash2 aria-hidden="true" />
          {t("delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function CardContextItems({ onStartRename, onDelete }: CardActionsProps) {
  const t = useTranslations("editor.guest.projects");

  return (
    <ContextMenuContent className="w-52">
      <ContextMenuItem className={ITEM_CLASS} onSelect={onStartRename}>
        <Pencil aria-hidden="true" />
        {t("rename")}
      </ContextMenuItem>
      <ContextMenuSeparator />
      <ContextMenuItem
        variant="destructive"
        className={ITEM_CLASS}
        onSelect={onDelete}
      >
        <Trash2 aria-hidden="true" />
        {t("delete")}
      </ContextMenuItem>
    </ContextMenuContent>
  );
}

interface CardContentProps extends CardActionsProps {
  readonly project: GuestProjectSummary;
  readonly now: Date;
  readonly isRenaming: boolean;
  readonly onRename: (name: string) => void;
  readonly onEndRename: () => void;
}

function CardContent({
  project,
  now,
  isRenaming,
  onRename,
  onEndRename,
  onStartRename,
  onDelete,
}: CardContentProps) {
  const t = useTranslations("editor.guest.projects");

  return (
    <>
      <ProjectCardFrame
        href={buildGuestProjectHref(project.id, "direct")}
        isShallow
        previewUrl={NO_PREVIEW}
        name={project.name}
        displayName={project.name}
        nameLabel={t("nameLabel")}
        updatedAt={new Date(project.updatedAt).toISOString()}
        now={now}
        isRenaming={isRenaming}
        onRename={onRename}
        onEndRename={onEndRename}
        onOpen={null}
      />
      <CardDropdown onStartRename={onStartRename} onDelete={onDelete} />
    </>
  );
}

export function GuestProjectCard({
  project,
  now,
  onRename,
  onDelete,
}: GuestProjectCardProps) {
  const [isRenaming, setIsRenaming] = useState(false);

  const handleStartRename = () => setIsRenaming(true);
  const handleEndRename = () => setIsRenaming(false);
  const handleRename = (name: string) => onRename(project.id, name);
  const handleDelete = () => onDelete(project);

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div className="group relative min-w-0">
          <CardContent
            project={project}
            now={now}
            isRenaming={isRenaming}
            onRename={handleRename}
            onEndRename={handleEndRename}
            onStartRename={handleStartRename}
            onDelete={handleDelete}
          />
        </div>
      </ContextMenuTrigger>
      <CardContextItems
        onStartRename={handleStartRename}
        onDelete={handleDelete}
      />
    </ContextMenu>
  );
}
