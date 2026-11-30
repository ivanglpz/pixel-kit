import { buildGuestProjectHref } from "@/utils/organizationRoutes";
import { ProjectTabFrame } from "../app-bar/ProjectTabFrame";
import { useHasUnsavedChanges } from "../bridge/useHasUnsavedChanges";
import { useAccountGate } from "../hooks/useAccountGate";
import type { GuestProjectSummary } from "../utils/guestProjects";
import { guestSessionId } from "../utils/guestSource";

interface GuestProjectTabProps {
  readonly project: GuestProjectSummary;
  readonly isSelected: boolean;
  readonly onRename: (projectId: string, name: string) => void;
  readonly onClose: (projectId: string) => void;
}

export function GuestProjectTab({
  project,
  isSelected,
  onRename,
  onClose,
}: GuestProjectTabProps) {
  const hasUnsavedChanges = useHasUnsavedChanges(guestSessionId(project.id));
  const { requestAccount } = useAccountGate();

  const handleRename = (name: string) => onRename(project.id, name);
  const handleShare = () => requestAccount("share");
  const handleClose = () => onClose(project.id);

  return (
    <ProjectTabFrame
      href={buildGuestProjectHref(project.id)}
      isShallow
      mode="DESIGN_MODE"
      name={project.name}
      isNameLoading={false}
      isSelected={isSelected}
      isClosing={false}
      isPublic={false}
      canEdit
      hasUnsavedChanges={hasUnsavedChanges}
      onRename={handleRename}
      onTogglePublic={handleShare}
      onCopyLink={handleShare}
      onClose={handleClose}
    />
  );
}
