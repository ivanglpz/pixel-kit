import type { ProjectTab as ProjectTabData } from "./tabs";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { buildProjectHref, buildProjectShareUrl } from "@/config/routes";
import { useTranslations } from "next-intl";
import { useHasUnsavedChanges } from "../bridge/useHasUnsavedChanges";
import { useAccountGate } from "../hooks/useAccountGate";
import { useProject } from "@/editor/hooks/project/useProject";
import { useRenameProject } from "@/editor/hooks/project/useRenameProject";
import { useSetProjectVisibility } from "@/editor/hooks/project/useSetProjectVisibility";
import { useState } from "react";
import { ProjectSettingsDialog } from "./ProjectSettingsDialog";
import { ProjectTabFrame } from "./ProjectTabFrame";

interface ProjectTabProps {
  readonly tab: ProjectTabData;
  readonly isSelected: boolean;
  readonly isClosing: boolean;
  readonly onClose: (projectId: string) => void;
  readonly onCloseOthers: ((projectId: string) => void) | null;
}

function useShareActions(tab: ProjectTabData) {
  const project = useProject(tab._id);
  const setProjectVisibility = useSetProjectVisibility();
  const { copy } = useCopyToClipboard();
  const tToasts = useTranslations("toasts");
  const { runOrGate } = useAccountGate();

  const summary = project.data?.summary ?? null;
  const isPublic = summary?.isPublic ?? tab.isPublic;

  const handleTogglePublic = () => {
    if (summary === null) return;
    runOrGate("share", () =>
      setProjectVisibility.mutate({ _id: tab._id, isPublic: !isPublic }),
    );
  };

  const handleCopyLink = () =>
    runOrGate("share", () =>
      copy(
        buildProjectShareUrl(
          window.location.origin,
          {
            projectId: tab._id,
            projectSlug: summary?.slug ?? null,
            organizationSlug: summary?.organizationSlug ?? null,
          },
          true,
        ),
        tToasts("linkCopied"),
      ),
    );

  return {
    isPublic,
    canEdit: summary !== null,
    handleTogglePublic,
    handleCopyLink,
  };
}

function useProjectTabState(tab: ProjectTabData) {
  const project = useProject(tab._id);
  const renameProject = useRenameProject();
  const hasUnsavedChanges = useHasUnsavedChanges(tab._id);
  const share = useShareActions(tab);

  const summary = project.data?.summary ?? null;
  const savedName = summary?.name ?? null;
  const name = renameProject.isPending
    ? renameProject.variables.name
    : savedName;

  const handleRename = (nextName: string) => {
    if (summary === null) return;
    renameProject.mutate({ _id: tab._id, name: nextName });
  };

  return {
    name,
    isPublic: share.isPublic,
    canEdit: share.canEdit,
    isNameLoading: name === null && project.isPending,
    hasUnsavedChanges,
    handleRename,
    handleTogglePublic: share.handleTogglePublic,
    handleCopyLink: share.handleCopyLink,
  };
}

export function ProjectTab({
  tab,
  isSelected,
  isClosing,
  onClose,
  onCloseOthers,
}: ProjectTabProps) {
  const state = useProjectTabState(tab);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const handleClose = () => onClose(tab._id);

  return (
    <>
      <ProjectTabFrame
        href={buildProjectHref(tab._id)}
        isShallow={false}
        mode={tab.mode}
        name={state.name}
        isNameLoading={state.isNameLoading}
        isSelected={isSelected}
        isClosing={isClosing}
        isPublic={state.isPublic}
        canEdit={state.canEdit}
        hasUnsavedChanges={state.hasUnsavedChanges}
        onRename={state.handleRename}
        onTogglePublic={state.handleTogglePublic}
        onCopyLink={state.handleCopyLink}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onClose={handleClose}
        onCloseOthers={
          onCloseOthers === null ? null : () => onCloseOthers(tab._id)
        }
      />
      <ProjectSettingsDialog
        projectId={tab._id}
        open={isSettingsOpen}
        onOpenChange={setIsSettingsOpen}
      />
    </>
  );
}
