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

type ProjectActionGroups = ReturnType<typeof buildProjectActions>;

interface ActionGroupsProps {
  readonly groups: ProjectActionGroups;
  readonly actionLabel: (actionId: ProjectActionId) => string;
  readonly onAction: (actionId: ProjectActionId) => void;
}

function useCopyProjectLink(project: IProject) {
  const t = useTranslations("dashboard.actions");
  const { copy } = useCopyToClipboard();

  return () => {
    const url = buildProjectShareUrl(
      window.location.origin,
      {
        projectId: project._id,
        projectSlug: project.slug,
        organizationSlug: project.organizationSlug,
      },
      project.isPublic,
    );
    copy(url, t("linkCopied"));
  };
}

function useProjectActionHandler({
  project,
  onRename,
  onDelete,
}: Pick<ProjectActionsMenuProps, "project" | "onRename" | "onDelete">) {
  const router = useRouter();
  const { addTab } = useTabs();
  const setProjectVisibility = useSetProjectVisibility();
  const duplicateProject = useDuplicateProject();
  const handleCopyLink = useCopyProjectLink(project);

  const href = buildProjectHref(project._id);

  const handleToggleVisibility = () =>
    setProjectVisibility.mutate({
      _id: project._id,
      isPublic: !project.isPublic,
    });

  const handleOpen = () => {
    addTab(project);
    void router.push(href);
  };

  const handleOpenNewTab = () => {
    addTab(project);
    window.open(href, "_blank", "noopener");
  };

  return (actionId: ProjectActionId) => {
    if (actionId === "open") return handleOpen();
    if (actionId === "open-new-tab") return handleOpenNewTab();
    if (actionId === "rename") return onRename();
    if (actionId === "duplicate") return duplicateProject.mutate(project._id);
    if (actionId === "toggle-public") return handleToggleVisibility();
    if (actionId === "copy-link") return handleCopyLink();
    return onDelete(project);
  };
}

function DropdownActionGroups({
  groups,
  actionLabel,
  onAction,
}: ActionGroupsProps) {
  return groups.map((group, groupIndex) => (
    <div key={group.map((action) => action.id).join(",")}>
      {groupIndex > 0 && <DropdownMenuSeparator />}
      {group.map((action) => {
        const Icon = ACTION_ICONS[action.id];
        return (
          <DropdownMenuItem
            key={action.id}
            variant={action.id === "delete" ? "destructive" : "default"}
            className={ITEM_CLASS}
            onSelect={() => onAction(action.id)}
          >
            <Icon aria-hidden="true" />
            {actionLabel(action.id)}
          </DropdownMenuItem>
        );
      })}
    </div>
  ));
}

function ContextActionGroups({
  groups,
  actionLabel,
  onAction,
}: ActionGroupsProps) {
  return groups.map((group, groupIndex) => (
    <div key={group.map((action) => action.id).join(",")}>
      {groupIndex > 0 && <ContextMenuSeparator />}
      {group.map((action) => {
        const Icon = ACTION_ICONS[action.id];
        return (
          <ContextMenuItem
            key={action.id}
            variant={action.id === "delete" ? "destructive" : "default"}
            className={ITEM_CLASS}
            onSelect={() => onAction(action.id)}
          >
            <Icon aria-hidden="true" />
            {actionLabel(action.id)}
          </ContextMenuItem>
        );
      })}
    </div>
  ));
}

function ProjectMenuButton({
  buttonClassName,
  groups,
  actionLabel,
  onAction,
}: ActionGroupsProps & { readonly buttonClassName: string }) {
  const t = useTranslations("dashboard.actions");
  return (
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
        <DropdownActionGroups
          groups={groups}
          actionLabel={actionLabel}
          onAction={onAction}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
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
  const handleAction = useProjectActionHandler({ project, onRename, onDelete });

  const groups = buildProjectActions(role);
  const toggleLabel = project.isPublic ? t("makePrivate") : t("makePublic");
  const actionLabel = (actionId: ProjectActionId) =>
    actionId === "toggle-public" ? toggleLabel : t(actionId);

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div className={cn("group relative", className)}>
          {children}
          <ProjectMenuButton
            buttonClassName={buttonClassName}
            groups={groups}
            actionLabel={actionLabel}
            onAction={handleAction}
          />
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-52">
        <ContextActionGroups
          groups={groups}
          actionLabel={actionLabel}
          onAction={handleAction}
        />
      </ContextMenuContent>
    </ContextMenu>
  );
}
