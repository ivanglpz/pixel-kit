import type { ProjectTab as ProjectTabData } from "./tabs";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { buildProjectHref } from "@/config/routes";
import { useTranslations } from "next-intl";
import { useHasUnsavedChanges } from "../bridge/useHasUnsavedChanges";
import { useAccountGate } from "../hooks/useAccountGate";
import { useProject } from "@/editor/hooks/project/useProject";
import { useRenameProject } from "@/editor/hooks/project/useRenameProject";
import { useSetProjectVisibility } from "@/editor/hooks/project/useSetProjectVisibility";
import { ProjectTabFrame } from "./ProjectTabFrame";

interface ProjectTabProps {
  readonly tab: ProjectTabData;
  readonly isSelected: boolean;
  readonly isClosing: boolean;
  readonly onClose: (projectId: string) => void;
  readonly onCloseOthers: ((projectId: string) => void) | null;
}

export function ProjectTab({
  tab,
  isSelected,
  isClosing,
  onClose,
  onCloseOthers,
}: ProjectTabProps) {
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

  const handleClose = () => onClose(tab._id);

  return (
    <ProjectTabFrame
      href={buildProjectHref(tab._id)}
      isShallow={false}
      mode={tab.mode}
      name={name}
      isNameLoading={name === null && project.isPending}
      isSelected={isSelected}
      isClosing={isClosing}
      isPublic={isPublic}
      canEdit={summary !== null}
      hasUnsavedChanges={hasUnsavedChanges}
      onRename={handleRename}
      onTogglePublic={handleTogglePublic}
      onCopyLink={handleCopyLink}
      onClose={handleClose}
      onCloseOthers={
        onCloseOthers === null ? null : () => onCloseOthers(tab._id)
      }
    />
  );
}
