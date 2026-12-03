import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { Copy, Pencil, X, XSquare } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

interface ProjectTabMenuProps {
  readonly isPublic: boolean;
  readonly canEdit: boolean;
  readonly onRename: () => void;
  readonly onTogglePublic: () => void;
  readonly onCopyLink: () => void;
  readonly onClose: () => void;
  readonly onCloseOthers: (() => void) | null;
  readonly children: ReactNode;
}

interface ShareItemsProps {
  readonly isPublic: boolean;
  readonly canEdit: boolean;
  readonly onRename: () => void;
  readonly onTogglePublic: () => void;
  readonly onCopyLink: () => void;
}

interface CloseItemsProps {
  readonly onClose: () => void;
  readonly onCloseOthers: (() => void) | null;
}

function ShareItems({
  isPublic,
  canEdit,
  onRename,
  onTogglePublic,
  onCopyLink,
}: ShareItemsProps) {
  const t = useTranslations("editor.tab");

  return (
    <>
      <ContextMenuItem
        className="text-xs"
        disabled={!canEdit}
        onSelect={onRename}
      >
        <Pencil size={14} />
        {t("rename")}
      </ContextMenuItem>
      <ContextMenuCheckboxItem
        className="text-xs"
        checked={isPublic}
        disabled={!canEdit}
        onCheckedChange={onTogglePublic}
      >
        {t("public")}
      </ContextMenuCheckboxItem>
      <ContextMenuItem
        className="text-xs"
        disabled={!isPublic}
        onSelect={onCopyLink}
      >
        <Copy size={14} />
        {t("copyLink")}
      </ContextMenuItem>
    </>
  );
}

function CloseItems({ onClose, onCloseOthers }: CloseItemsProps) {
  const t = useTranslations("editor.tab");

  return (
    <>
      <ContextMenuItem className="text-xs" onSelect={onClose}>
        <X size={14} />
        {t("closeTab")}
      </ContextMenuItem>
      <ContextMenuItem
        className="text-xs"
        disabled={onCloseOthers === null}
        onSelect={() => {
          if (onCloseOthers !== null) onCloseOthers();
        }}
      >
        <XSquare size={14} />
        {t("closeOtherTabs")}
      </ContextMenuItem>
    </>
  );
}

export function ProjectTabMenu({
  isPublic,
  canEdit,
  onRename,
  onTogglePublic,
  onCopyLink,
  onClose,
  onCloseOthers,
  children,
}: ProjectTabMenuProps) {
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent
        className="w-48"
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <ShareItems
          isPublic={isPublic}
          canEdit={canEdit}
          onRename={onRename}
          onTogglePublic={onTogglePublic}
          onCopyLink={onCopyLink}
        />
        <ContextMenuSeparator />
        <CloseItems onClose={onClose} onCloseOthers={onCloseOthers} />
      </ContextMenuContent>
    </ContextMenu>
  );
}
