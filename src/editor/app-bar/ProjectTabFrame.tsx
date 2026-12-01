import type { Route } from "next";
import { IconButton } from "@/components/ui/icon-button";
import type { MODE } from "@/domain/types";
import { cn } from "@/lib/utils";
import { Loader2, X } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { InlineRenameInput } from "@/components/InlineRenameInput";
import { useScrollIntoViewWhen } from "../hooks/useScrollIntoViewWhen";
import { ICON_MODES_TABS } from "./mode-icons";
import { ProjectTabMenu } from "./ProjectTabMenu";

const UNTITLED_NAME = "Untitled";

interface ProjectTabFrameProps {
  readonly href: Route;
  readonly isShallow: boolean;
  readonly mode: MODE;
  readonly name: string | null;
  readonly isNameLoading: boolean;
  readonly isSelected: boolean;
  readonly isClosing: boolean;
  readonly isPublic: boolean;
  readonly canEdit: boolean;
  readonly hasUnsavedChanges: boolean;
  readonly onRename: (name: string) => void;
  readonly onTogglePublic: () => void;
  readonly onCopyLink: () => void;
  readonly onClose: () => void;
  readonly onCloseOthers: (() => void) | null;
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

export function ProjectTabFrame({
  href,
  isShallow,
  mode,
  name,
  isNameLoading,
  isSelected,
  isClosing,
  isPublic,
  canEdit,
  hasUnsavedChanges,
  onRename,
  onTogglePublic,
  onCopyLink,
  onClose,
  onCloseOthers,
}: ProjectTabFrameProps) {
  const t = useTranslations("editor.tab");
  const tabRef = useRef<HTMLDivElement>(null);

  const [isRenaming, setIsRenaming] = useState(false);

  const displayName = name ?? UNTITLED_NAME;

  const handleStartRename = () => {
    if (!canEdit) return;
    setIsRenaming(true);
  };

  const handleEndRename = () => setIsRenaming(false);

  const handleClose = () => {
    if (isClosing) return;
    onClose();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target instanceof HTMLInputElement) return;
    if (event.key === "Delete") handleClose();
  };

  useScrollIntoViewWhen(tabRef, isSelected);

  const icon = (
    <span aria-hidden="true" className="shrink-0 text-subtle [&_svg]:size-3.5">
      {ICON_MODES_TABS[mode]}
    </span>
  );

  return (
    <ProjectTabMenu
      isPublic={isPublic}
      canEdit={canEdit}
      onRename={handleStartRename}
      onTogglePublic={onTogglePublic}
      onCopyLink={onCopyLink}
      onClose={handleClose}
      onCloseOthers={onCloseOthers}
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
              onCommit={onRename}
              onClose={handleEndRename}
              variant="underline"
            />
          </div>
        ) : (
          <Link
            href={href}
            shallow={isShallow}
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
