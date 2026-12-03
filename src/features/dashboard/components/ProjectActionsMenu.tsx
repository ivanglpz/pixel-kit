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
import type { IProject } from "@/domain/types";
import { useDuplicateProject } from "@/features/projects";
import { useSetProjectVisibility, useTabs } from "@/editor/projects";
import { cn } from "@/lib/utils";
import type { OrganizationRole } from "@/domain/organization-permissions";
import { buildProjectHref, buildProjectShareUrl } from "@/config/routes";
import {
  buildProjectActions,
  type ProjectActionId,
} from "@/features/dashboard/utils/project-list";
import {
  BookOpen,
  Copy,
  ExternalLink,
  Globe,
  Link as LinkIcon,
  MoreHorizontal,
  Pencil,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/router";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";

const ACTION_ICONS: Readonly<Record<ProjectActionId, LucideIcon>> = {
  open: BookOpen,
  "open-new-tab": ExternalLink,
  rename: Pencil,
  duplicate: Copy,
  "toggle-public": Globe,
  "copy-link": LinkIcon,
  delete: Trash2,
};

const ITEM_CLASS = "gap-2 text-xs";

interface ProjectActionsMenuProps {
  readonly project: IProject;
  readonly role: OrganizationRole;
  readonly className: string;
  readonly buttonClassName: string;
  readonly onRename: () => void;
  readonly onDelete: (project: IProject) => void;
  readonly children: ReactNode;
}

export function ProjectActionsMenu({
  project,
  role,
  className,
  buttonClassName,
  onRename,
  onDelete,
  children,
}: ProjectActionsMenuProps) {
  const t = useTranslations("dashboard.actions");
  const router = useRouter();

  const { addTab } = useTabs();
  const setProjectVisibility = useSetProjectVisibility();
  const duplicateProject = useDuplicateProject();
  const { copy } = useCopyToClipboard();

  const groups = buildProjectActions(role);
  const href = buildProjectHref(project._id);
  const toggleLabel = project.isPublic ? t("makePrivate") : t("makePublic");
  const actionLabel = (actionId: ProjectActionId) =>
    actionId === "toggle-public" ? toggleLabel : t(actionId);

  const handleCopyLink = () => {
    const url = buildProjectShareUrl(
      window.location.origin,
      project._id,
      project.isPublic,
    );
    copy(url, t("linkCopied"));
  };

  const handleAction = (actionId: ProjectActionId) => {
    if (actionId === "open") {
      addTab(project);
      void router.push(href);
      return;
    }
    if (actionId === "open-new-tab") {
      addTab(project);
      window.open(href, "_blank", "noopener");
      return;
    }
    if (actionId === "rename") {
      onRename();
      return;
    }
    if (actionId === "duplicate") {
      duplicateProject.mutate(project._id);
      return;
    }
    if (actionId === "toggle-public") {
      setProjectVisibility.mutate({
        _id: project._id,
        isPublic: !project.isPublic,
      });
      return;
    }
    if (actionId === "copy-link") {
      handleCopyLink();
      return;
    }
    onDelete(project);
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div className={cn("group relative", className)}>
          {children}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <IconButton
                aria-label={t("menu")}
                className={cn(
                  "opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100 data-[state=open]:opacity-100",
                  buttonClassName,
                )}
              >
                <MoreHorizontal aria-hidden="true" />
              </IconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              {groups.map((group, groupIndex) => (
                <div key={group.map((action) => action.id).join(",")}>
                  {groupIndex > 0 && <DropdownMenuSeparator />}
                  {group.map((action) => {
                    const Icon = ACTION_ICONS[action.id];
                    return (
                      <DropdownMenuItem
                        key={action.id}
                        variant={
                          action.id === "delete" ? "destructive" : "default"
                        }
                        className={ITEM_CLASS}
                        onSelect={() => handleAction(action.id)}
                      >
                        <Icon aria-hidden="true" />
                        {actionLabel(action.id)}
                      </DropdownMenuItem>
                    );
                  })}
                </div>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-52">
        {groups.map((group, groupIndex) => (
          <div key={group.map((action) => action.id).join(",")}>
            {groupIndex > 0 && <ContextMenuSeparator />}
            {group.map((action) => {
              const Icon = ACTION_ICONS[action.id];
              return (
                <ContextMenuItem
                  key={action.id}
                  variant={action.id === "delete" ? "destructive" : "default"}
                  className={ITEM_CLASS}
                  onSelect={() => handleAction(action.id)}
                >
                  <Icon aria-hidden="true" />
                  {actionLabel(action.id)}
                </ContextMenuItem>
              );
            })}
          </div>
        ))}
      </ContextMenuContent>
    </ContextMenu>
  );
}
