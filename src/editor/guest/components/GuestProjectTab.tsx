import { buildGuestProjectHref } from "@/config/routes";
import { ProjectTabFrame } from "@/editor/app-bar/ProjectTabFrame";
import { useHasUnsavedChanges } from "@/editor/bridge/useHasUnsavedChanges";
import { useAccountGate } from "@/editor/hooks/useAccountGate";
import type { GuestProjectSummary } from "@/editor/guest/utils/guest-projects";
import { guestSessionId } from "@/editor/guest/utils/guest-source";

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
      href={buildGuestProjectHref(project.id, "direct")}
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
      onOpenSettings={handleShare}
      onClose={handleClose}
      onCloseOthers={null}
    />
  );
}
