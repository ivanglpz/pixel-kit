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
import { MoreHorizontal } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

interface AssetTileMenuProps {
  readonly name: string;
  readonly organizationAssetsHref: Route | null;
  readonly onInsert: (() => void) | null;
  readonly onUseAsFill: (() => void) | null;
  readonly onDelete: (() => void) | null;
  readonly children: ReactNode;
}

const SHOW_IN_ORGANIZATION_LABEL = "Show in organization assets";

export function AssetTileMenu({
  name,
  organizationAssetsHref,
  onInsert,
  onUseAsFill,
  onDelete,
  children,
}: AssetTileMenuProps) {
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div className="group relative">
          {children}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <IconButton
                aria-label={`More actions for ${name}`}
                size="icon-xs"
                className="absolute top-1 right-1 bg-panel/90 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 data-[state=open]:opacity-100 [@media(hover:none)]:opacity-100"
              >
                <MoreHorizontal aria-hidden="true" />
              </IconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              {onInsert !== null && (
                <DropdownMenuItem className="text-xs" onSelect={onInsert}>
                  Insert on canvas
                </DropdownMenuItem>
              )}
              {onUseAsFill !== null && (
                <DropdownMenuItem className="text-xs" onSelect={onUseAsFill}>
                  Use as fill
                </DropdownMenuItem>
              )}
              {organizationAssetsHref !== null && (
                <DropdownMenuItem asChild className="text-xs">
                  <Link href={organizationAssetsHref}>
                    {SHOW_IN_ORGANIZATION_LABEL}
                  </Link>
                </DropdownMenuItem>
              )}
              {onDelete !== null && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    className="text-xs"
                    onSelect={onDelete}
                  >
                    Delete image...
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-52">
        {onInsert !== null && (
          <ContextMenuItem className="text-xs" onSelect={onInsert}>
            Insert on canvas
          </ContextMenuItem>
        )}
        {onUseAsFill !== null && (
          <ContextMenuItem className="text-xs" onSelect={onUseAsFill}>
            Use as fill
          </ContextMenuItem>
        )}
        {organizationAssetsHref !== null && (
          <ContextMenuItem asChild className="text-xs">
            <Link href={organizationAssetsHref}>
              {SHOW_IN_ORGANIZATION_LABEL}
            </Link>
          </ContextMenuItem>
        )}
        {onDelete !== null && (
          <>
            <ContextMenuSeparator />
            <ContextMenuItem
              variant="destructive"
              className="text-xs"
              onSelect={onDelete}
            >
              Delete image...
            </ContextMenuItem>
          </>
        )}
      </ContextMenuContent>
    </ContextMenu>
  );
}
