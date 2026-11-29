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
import { useTranslations } from "next-intl";

interface AssetTileMenuProps {
  readonly name: string;
  readonly organizationAssetsHref: Route | null;
  readonly onInsert: (() => void) | null;
  readonly onUseAsFill: (() => void) | null;
  readonly onDelete: (() => void) | null;
  readonly children: ReactNode;
}

export function AssetTileMenu({
  name,
  organizationAssetsHref,
  onInsert,
  onUseAsFill,
  onDelete,
  children,
}: AssetTileMenuProps) {
  const t = useTranslations("editor.assets.menu");
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div className="group relative">
          {children}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <IconButton
                aria-label={t("moreActions", { name })}
                size="icon-xs"
                className="absolute top-1 right-1 bg-panel/90 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 data-[state=open]:opacity-100 [@media(hover:none)]:opacity-100"
              >
                <MoreHorizontal aria-hidden="true" />
              </IconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              {onInsert !== null && (
                <DropdownMenuItem className="text-xs" onSelect={onInsert}>
                  {t("insert")}
                </DropdownMenuItem>
              )}
              {onUseAsFill !== null && (
                <DropdownMenuItem className="text-xs" onSelect={onUseAsFill}>
                  {t("useAsFill")}
                </DropdownMenuItem>
              )}
              {organizationAssetsHref !== null && (
                <DropdownMenuItem asChild className="text-xs">
                  <Link href={organizationAssetsHref}>
                    {t("showInOrganization")}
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
                    {t("delete")}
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
            {t("insert")}
          </ContextMenuItem>
        )}
        {onUseAsFill !== null && (
          <ContextMenuItem className="text-xs" onSelect={onUseAsFill}>
            {t("useAsFill")}
          </ContextMenuItem>
        )}
        {organizationAssetsHref !== null && (
          <ContextMenuItem asChild className="text-xs">
            <Link href={organizationAssetsHref}>{t("showInOrganization")}</Link>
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
              {t("delete")}
            </ContextMenuItem>
          </>
        )}
      </ContextMenuContent>
    </ContextMenu>
  );
}
