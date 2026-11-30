import { X } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { IconButton } from "@/components/ui/icon-button";
import { cn } from "@/lib/utils";
import { buildGuestProjectHref } from "@/utils/organizationRoutes";
import { ProjectTabMenu } from "../app-bar/ProjectTabMenu";
import { useHasUnsavedChanges } from "../bridge/useHasUnsavedChanges";
import { InlineRenameInput } from "../components/InlineRenameInput";
import { useAccountGate } from "../hooks/useAccountGate";
import { useScrollIntoViewWhen } from "../hooks/useScrollIntoViewWhen";
import { ICON_MODES_TABS } from "../icons/mode";
import type { GuestProjectSummary } from "../utils/guestProjects";
import { guestSessionId } from "../utils/guestSource";

interface GuestProjectTabProps {
  readonly project: GuestProjectSummary;
  readonly isSelected: boolean;
  readonly onRename: (projectId: string, name: string) => void;
  readonly onClose: (projectId: string) => void;
}

function resolveCloseIconClass(
  isSelected: boolean,
  hasUnsavedChanges: boolean,
): string {
  const revealed = "group-hover:block group-focus-within:block";
  if (hasUnsavedChanges) return `hidden ${revealed}`;
  if (isSelected) return "block";
  return `hidden ${revealed}`;
}

export function GuestProjectTab({
  project,
  isSelected,
  onRename,
  onClose,
}: GuestProjectTabProps) {
  const t = useTranslations("editor.tab");
  const tabRef = useRef<HTMLDivElement>(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const hasUnsavedChanges = useHasUnsavedChanges(guestSessionId(project.id));
  const { requestAccount } = useAccountGate();

  const handleStartRename = () => setIsRenaming(true);
  const handleEndRename = () => setIsRenaming(false);
  const handleRename = (name: string) => onRename(project.id, name);
  const handleShare = () => requestAccount("share");
  const handleClose = () => onClose(project.id);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target instanceof HTMLInputElement) return;
    if (event.key === "Delete") handleClose();
  };

  useScrollIntoViewWhen(tabRef, isSelected);

  const icon = (
    <span aria-hidden="true" className="shrink-0 text-subtle [&_svg]:size-3.5">
      {ICON_MODES_TABS.DESIGN_MODE}
    </span>
  );

  return (
    <ProjectTabMenu
      isPublic={false}
      canEdit
      onRename={handleStartRename}
      onTogglePublic={handleShare}
      onCopyLink={handleShare}
      onClose={handleClose}
    >
      <div
        ref={tabRef}
        role="presentation"
        onKeyDown={handleKeyDown}
        className={cn(
          "group flex h-8 w-44 shrink-0 items-center gap-1.5 rounded-md pr-1 pl-2 text-xs transition-colors has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-brand/60 motion-reduce:transition-none",
          isSelected
            ? "bg-selected font-medium text-text"
            : "text-subtle hover:bg-field-hover hover:text-text",
        )}
      >
        {isRenaming ? (
          <div
            role="tab"
            aria-selected={isSelected}
            className="flex h-full min-w-0 flex-1 items-center gap-1.5"
          >
            {icon}
            <InlineRenameInput
              label={project.name}
              ariaLabel={t("nameLabel")}
              onCommit={handleRename}
              onClose={handleEndRename}
              variant="underline"
            />
          </div>
        ) : (
          <Link
            href={buildGuestProjectHref(project.id)}
            shallow
            title={project.name}
            role="tab"
            aria-selected={isSelected}
            aria-current={isSelected ? "page" : undefined}
            draggable={false}
            onDoubleClick={handleStartRename}
            className="flex h-full min-w-0 flex-1 items-center gap-1.5 rounded-sm outline-none"
          >
            {icon}
            <span className="min-w-0 flex-1 truncate">{project.name}</span>
          </Link>
        )}
        <IconButton
          aria-label={t("close", { name: project.name })}
          size="icon-xs"
          className="size-5 shrink-0 [&_svg:not([class*='size-'])]:size-3"
          onClick={handleClose}
        >
          <span className="grid size-3 place-items-center">
            {hasUnsavedChanges && (
              <span
                role="img"
                aria-label={t("unsaved")}
                className="size-1.5 rounded-full bg-brand [grid-area:1/1] group-focus-within:hidden group-hover:hidden"
              />
            )}
            <X
              aria-hidden="true"
              className={cn(
                "[grid-area:1/1]",
                resolveCloseIconClass(isSelected, hasUnsavedChanges),
              )}
            />
          </span>
        </IconButton>
      </div>
    </ProjectTabMenu>
  );
}
