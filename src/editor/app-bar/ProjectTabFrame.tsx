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
  readonly onOpenSettings: () => void;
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

interface TabLabelProps {
  readonly href: Route;
  readonly isShallow: boolean;
  readonly mode: MODE;
  readonly name: string | null;
  readonly displayName: string;
  readonly isNameLoading: boolean;
  readonly isSelected: boolean;
  readonly isRenaming: boolean;
  readonly onRename: (name: string) => void;
  readonly onStartRename: () => void;
  readonly onEndRename: () => void;
}

interface TabCloseProps {
  readonly displayName: string;
  readonly isClosing: boolean;
  readonly isSelected: boolean;
  readonly hasUnsavedChanges: boolean;
  readonly onClose: () => void;
}

function TabIcon({ mode }: { readonly mode: MODE }) {
  return (
    <span aria-hidden="true" className="shrink-0 text-subtle [&_svg]:size-3.5">
      {ICON_MODES_TABS[mode]}
    </span>
  );
}

function TabName({
  displayName,
  isNameLoading,
}: {
  readonly displayName: string;
  readonly isNameLoading: boolean;
}) {
  if (isNameLoading)
    return (
      <span
        aria-hidden="true"
        className="h-2.5 w-20 animate-pulse rounded-sm bg-field motion-reduce:animate-none"
      />
    );
  return <span className="min-w-0 flex-1 truncate">{displayName}</span>;
}

interface TabRenamingProps {
  readonly name: string;
  readonly mode: MODE;
  readonly isSelected: boolean;
  readonly onRename: (name: string) => void;
  readonly onEndRename: () => void;
}

function TabRenaming({
  name,
  mode,
  isSelected,
  onRename,
  onEndRename,
}: TabRenamingProps) {
  const t = useTranslations("editor.tab");

  return (
    <div
      role="tab"
      aria-selected={isSelected}
      className="flex h-full min-w-0 flex-1 items-center gap-1.5"
    >
      <TabIcon mode={mode} />
      <InlineRenameInput
        label={name}
        ariaLabel={t("nameLabel")}
        onCommit={onRename}
        onClose={onEndRename}
        variant="underline"
      />
    </div>
  );
}

type TabLinkProps = Pick<
  TabLabelProps,
  | "href"
  | "isShallow"
  | "mode"
  | "displayName"
  | "isNameLoading"
  | "isSelected"
  | "onStartRename"
>;

function TabLink(props: TabLinkProps) {
  return (
    <Link
      href={props.href}
      shallow={props.isShallow}
      title={props.displayName}
      role="tab"
      aria-selected={props.isSelected}
      aria-current={props.isSelected ? "page" : undefined}
      draggable={false}
      onDoubleClick={props.onStartRename}
      className="flex h-full min-w-0 flex-1 items-center gap-1.5 rounded-sm outline-none"
    >
      <TabIcon mode={props.mode} />
      <TabName
        displayName={props.displayName}
        isNameLoading={props.isNameLoading}
      />
    </Link>
  );
}

function TabLabel(props: TabLabelProps) {
  if (props.isRenaming && props.name !== null)
    return (
      <TabRenaming
        name={props.name}
        mode={props.mode}
        isSelected={props.isSelected}
        onRename={props.onRename}
        onEndRename={props.onEndRename}
      />
    );

  return <TabLink {...props} />;
}

function TabCloseIcon({
  isSelected,
  hasUnsavedChanges,
}: Pick<TabCloseProps, "isSelected" | "hasUnsavedChanges">) {
  const t = useTranslations("editor.tab");

  return (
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
  );
}

function TabClose(props: TabCloseProps) {
  const t = useTranslations("editor.tab");

  if (props.isClosing)
    return (
      <Loader2
        aria-label={t("saving")}
        role="img"
        className="mr-1 size-3.5 shrink-0 animate-spin motion-reduce:animate-none"
      />
    );

  return (
    <IconButton
      aria-label={t("close", { name: props.displayName })}
      size="icon-xs"
      className="size-5 shrink-0 [&_svg:not([class*='size-'])]:size-3"
      onClick={props.onClose}
    >
      <TabCloseIcon
        isSelected={props.isSelected}
        hasUnsavedChanges={props.hasUnsavedChanges}
      />
    </IconButton>
  );
}

function useTabFrameState(
  canEdit: boolean,
  isClosing: boolean,
  onClose: () => void,
) {
  const [isRenaming, setIsRenaming] = useState(false);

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

  return {
    isRenaming,
    handleStartRename,
    handleEndRename,
    handleClose,
    handleKeyDown,
  };
}

function tabFrameClass(isSelected: boolean) {
  return cn(
    "group flex h-8 w-44 shrink-0 items-center gap-1.5 rounded-md pr-1 pl-2 text-xs transition-colors has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-brand/60 motion-reduce:transition-none",
    isSelected
      ? "bg-selected font-medium text-text"
      : "text-subtle hover:bg-field-hover hover:text-text",
  );
}

export function ProjectTabFrame(props: ProjectTabFrameProps) {
  const tabRef = useRef<HTMLDivElement>(null);
  const state = useTabFrameState(props.canEdit, props.isClosing, props.onClose);
  const displayName = props.name ?? UNTITLED_NAME;

  useScrollIntoViewWhen(tabRef, props.isSelected);

  return (
    <ProjectTabMenu
      isPublic={props.isPublic}
      canEdit={props.canEdit}
      onRename={state.handleStartRename}
      onTogglePublic={props.onTogglePublic}
      onCopyLink={props.onCopyLink}
      onOpenSettings={props.onOpenSettings}
      onClose={state.handleClose}
      onCloseOthers={props.onCloseOthers}
    >
      <div
        ref={tabRef}
        role="presentation"
        onKeyDown={state.handleKeyDown}
        className={tabFrameClass(props.isSelected)}
      >
        <TabLabel
          {...props}
          displayName={displayName}
          isRenaming={state.isRenaming}
          onStartRename={state.handleStartRename}
          onEndRename={state.handleEndRename}
        />
        <TabClose
          displayName={displayName}
          isClosing={props.isClosing}
          isSelected={props.isSelected}
          hasUnsavedChanges={props.hasUnsavedChanges}
          onClose={state.handleClose}
        />
      </div>
    </ProjectTabMenu>
  );
}
