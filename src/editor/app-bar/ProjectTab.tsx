import { IconButton } from "@/components/ui/icon-button";
import { cn } from "@/lib/utils";
import type { ProjectTab as ProjectTabData } from "@/stores/tabs";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { buildProjectHref } from "@/utils/projectList";
import { Loader2, X } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { useHasUnsavedChanges } from "../bridge/useHasUnsavedChanges";
import { InlineRenameInput } from "../components/InlineRenameInput";
import { useAccountGate } from "../hooks/useAccountGate";
import { useProject } from "../hooks/useProject";
import { useScrollIntoViewWhen } from "../hooks/useScrollIntoViewWhen";
import { useRenameProject } from "../hooks/useRenameProject";
import { useSetProjectVisibility } from "../hooks/useSetProjectVisibility";
import { ICON_MODES_TABS } from "../icons/mode";
import { ProjectTabMenu } from "./ProjectTabMenu";
import { useTranslations } from "next-intl";

const UNTITLED_NAME = "Untitled";

interface ProjectTabProps {
  readonly tab: ProjectTabData;
  readonly isSelected: boolean;
  readonly isClosing: boolean;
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

export function ProjectTab({
  tab,
  isSelected,
  isClosing,
  onClose,
}: ProjectTabProps) {
  const t = useTranslations("editor.tab");
  const tabRef = useRef<HTMLDivElement>(null);

  const [isRenaming, setIsRenaming] = useState(false);

  const project = useProject(tab._id);
  const renameProject = useRenameProject();
  const setProjectVisibility = useSetProjectVisibility();
  const { copy } = useCopyToClipboard();
  const tToasts = useTranslations("toasts");
  const hasUnsavedChanges = useHasUnsavedChanges(tab._id);
  const { runOrGate } = useAccountGate();

  const summary = project.data?.summary ?? null;
  const isPublic = summary?.isPublic ?? tab.isPublic;
  const savedName = summary?.name ?? null;
  const name = renameProject.isPending
    ? renameProject.variables.name
    : savedName;
  const displayName = name ?? UNTITLED_NAME;
  const isNameLoading = name === null && project.isPending;

  const handleStartRename = () => {
    if (summary === null) return;
    setIsRenaming(true);
  };

  const handleEndRename = () => setIsRenaming(false);

  const handleRename = (nextName: string) => {
    if (summary === null) return;
    renameProject.mutate({ _id: tab._id, name: nextName });
  };

  const handleTogglePublic = () => {
    if (summary === null) return;
    runOrGate("share", () =>
      setProjectVisibility.mutate({ _id: tab._id, isPublic: !isPublic }),
    );
  };

  const handleCopyLink = () =>
    runOrGate("share", () =>
      copy(
        `${window.location.origin}/project/${tab._id}`,
        tToasts("linkCopied"),
      ),
    );

  const handleClose = () => {
    if (isClosing) return;
    onClose(tab._id);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target instanceof HTMLInputElement) return;
    if (event.key === "Delete") handleClose();
  };

  useScrollIntoViewWhen(tabRef, isSelected);

  const icon = (
    <span aria-hidden="true" className="shrink-0 text-subtle [&_svg]:size-3.5">
      {ICON_MODES_TABS[tab.mode]}
    </span>
  );

  return (
    <ProjectTabMenu
      isPublic={isPublic}
      canEdit={summary !== null}
      onRename={handleStartRename}
      onTogglePublic={handleTogglePublic}
      onCopyLink={handleCopyLink}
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
        {isRenaming && name !== null ? (
          <div
            role="tab"
            aria-selected={isSelected}
            className="flex h-full min-w-0 flex-1 items-center gap-1.5"
          >
            {icon}
            <InlineRenameInput
              label={name}
              ariaLabel={t("nameLabel")}
              onCommit={handleRename}
              onClose={handleEndRename}
              variant="underline"
            />
          </div>
        ) : (
          <Link
            href={buildProjectHref(tab._id)}
            title={displayName}
            role="tab"
            aria-selected={isSelected}
            aria-current={isSelected ? "page" : undefined}
            draggable={false}
            onDoubleClick={handleStartRename}
            className="flex h-full min-w-0 flex-1 items-center gap-1.5 rounded-sm outline-none"
          >
            {icon}
            {isNameLoading ? (
              <span
                aria-hidden="true"
                className="h-2.5 w-20 animate-pulse rounded-sm bg-field motion-reduce:animate-none"
              />
            ) : (
              <span className="min-w-0 flex-1 truncate">{displayName}</span>
            )}
          </Link>
        )}
        {isClosing ? (
          <Loader2
            aria-label={t("saving")}
            role="img"
            className="mr-1 size-3.5 shrink-0 animate-spin motion-reduce:animate-none"
          />
        ) : (
          <IconButton
            aria-label={t("close", { name: displayName })}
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
        )}
      </div>
    </ProjectTabMenu>
  );
}
