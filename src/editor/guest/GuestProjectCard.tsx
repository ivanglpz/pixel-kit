import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ProjectPreview } from "@/components/dashboard/ProjectPreview";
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
import { usePastDateFormat } from "@/hooks/usePastDateFormat";
import { buildGuestProjectHref } from "@/utils/organizationRoutes";
import { InlineRenameInput } from "../components/InlineRenameInput";
import type { GuestProjectSummary } from "../utils/guestProjects";

const CARD_CLASS =
  "flex flex-col overflow-hidden rounded-xl border border-edge bg-panel outline-none transition-[border-color,box-shadow] duration-150 hover:border-line-muted hover:shadow-sm focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none";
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
  const { formatEditedAt } = usePastDateFormat();
  const [isRenaming, setIsRenaming] = useState(false);

  const edited = formatEditedAt(new Date(project.updatedAt).toISOString(), now);

  const handleStartRename = () => setIsRenaming(true);
  const handleEndRename = () => setIsRenaming(false);
  const handleRename = (name: string) => onRename(project.id, name);
  const handleDelete = () => onDelete(project);

  const content = (
    <>
      <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden bg-field">
        <ProjectPreview
          previewUrl={NO_PREVIEW}
          imageClassName="absolute inset-0 size-full object-cover"
          iconClassName="size-8"
        />
      </div>
      <div className="flex flex-col gap-0.5 p-3">
        {isRenaming ? (
          <InlineRenameInput
            label={project.name}
            ariaLabel={t("nameLabel")}
            onCommit={handleRename}
            onClose={handleEndRename}
            variant="underline"
          />
        ) : (
          <p
            title={project.name}
            className="truncate text-xs font-semibold text-text"
          >
            {project.name}
          </p>
        )}
        <p
          title={edited.title}
          className="truncate text-2xs text-subtle tabular-nums"
        >
          {edited.label}
        </p>
      </div>
    </>
  );

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div className="group relative min-w-0">
          {isRenaming ? (
            <div className={CARD_CLASS}>{content}</div>
          ) : (
            <Link
              href={buildGuestProjectHref(project.id)}
              shallow
              draggable={false}
              className={CARD_CLASS}
            >
              {content}
            </Link>
          )}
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
