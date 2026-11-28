import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { Copy, Pencil, X } from "lucide-react";
import type { ReactNode } from "react";

interface ProjectTabMenuProps {
  readonly isPublic: boolean;
  readonly canEdit: boolean;
  readonly onRename: () => void;
  readonly onTogglePublic: () => void;
  readonly onCopyLink: () => void;
  readonly onClose: () => void;
  readonly children: ReactNode;
}

export function ProjectTabMenu({
  isPublic,
  canEdit,
  onRename,
  onTogglePublic,
  onCopyLink,
  onClose,
  children,
}: ProjectTabMenuProps) {
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent
        className="w-48"
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <ContextMenuItem
          className="text-xs"
          disabled={!canEdit}
          onSelect={onRename}
        >
          <Pencil size={14} />
          Rename
        </ContextMenuItem>
        <ContextMenuCheckboxItem
          className="text-xs"
          checked={isPublic}
          disabled={!canEdit}
          onCheckedChange={onTogglePublic}
        >
          Public
        </ContextMenuCheckboxItem>
        <ContextMenuItem
          className="text-xs"
          disabled={!isPublic}
          onSelect={onCopyLink}
        >
          <Copy size={14} />
          Copy link
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem className="text-xs" onSelect={onClose}>
          <X size={14} />
          Close tab
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
