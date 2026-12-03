import {
  AlertTriangle,
  FilePlus,
  HardDrive,
  Loader2,
  Plus,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { CardGridSkeleton } from "@/components/CardGridSkeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useAccountGate } from "@/editor/hooks/useAccountGate";
import type { GuestProjectSummary } from "@/editor/guest/utils/guest-projects";
import { DeleteGuestProjectDialog } from "./DeleteGuestProjectDialog";
import { GuestProjectCard } from "./GuestProjectCard";
import type { GuestProjectsState } from "@/editor/guest/hooks/useGuestProjects";

const BRAND_BUTTON_CLASS = "bg-brand text-xs text-on-brand hover:bg-brand/90";

interface GuestProjectsViewProps {
  readonly state: GuestProjectsState;
  readonly isCreating: boolean;
  readonly onCreate: () => void;
  readonly onRename: (projectId: string, name: string) => void;
  readonly onDelete: (projectId: string) => Promise<boolean>;
}

interface CreateButtonProps {
  readonly isCreating: boolean;
  readonly onCreate: () => void;
}

function CreateButton({ isCreating, onCreate }: CreateButtonProps) {
  const t = useTranslations("editor.guest.projects");

  return (
    <Button
      type="button"
      size="sm"
      disabled={isCreating}
      className={BRAND_BUTTON_CLASS}
      onClick={onCreate}
    >
      {isCreating ? (
        <Loader2
          aria-hidden="true"
          className="animate-spin motion-reduce:animate-none"
        />
      ) : (
        <Plus aria-hidden="true" />
      )}
      {t("newProject")}
    </Button>
  );
}

function ProjectsHeader({ isCreating, onCreate }: CreateButtonProps) {
  const t = useTranslations("editor.guest.projects");

  return (
    <div className="flex items-center justify-between gap-3">
      <h1 className="text-base font-semibold">{t("title")}</h1>
      <CreateButton isCreating={isCreating} onCreate={onCreate} />
    </div>
  );
}

function CreateAccountButton() {
  const t = useTranslations("editor.guest.projects");
  const { requestAccount } = useAccountGate();

  const handleCreateAccount = () => requestAccount("save");

  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className="text-xs"
      onClick={handleCreateAccount}
    >
      {t("createAccount")}
    </Button>
  );
}

function StorageNotice({ state }: { readonly state: GuestProjectsState }) {
  const t = useTranslations("editor.guest.projects");

  const isUnavailable =
    state.kind === "ready" && state.storage === "unavailable";

  return isUnavailable ? (
    <Alert variant="destructive" className="text-xs">
      <AlertTriangle aria-hidden="true" />
      <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span>{t("unavailable")}</span>
        <CreateAccountButton />
      </AlertDescription>
    </Alert>
  ) : (
    <Alert role="note" className="border-edge bg-panel text-xs">
      <HardDrive aria-hidden="true" />
      <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-xs text-subtle">
        <span>{t("notice")}</span>
        <CreateAccountButton />
      </AlertDescription>
    </Alert>
  );
}

function EmptyProjects({ isCreating, onCreate }: CreateButtonProps) {
  const t = useTranslations("editor.guest.projects");

  return (
    <div
      role="status"
      className="flex flex-col items-center gap-1 px-4 py-16 text-center"
    >
      <FilePlus aria-hidden="true" size={20} className="text-faint" />
      <p className="text-xs font-medium text-text">{t("emptyTitle")}</p>
      <p className="text-2xs text-subtle">{t("emptyDescription")}</p>
      <div className="mt-2">
        <CreateButton isCreating={isCreating} onCreate={onCreate} />
      </div>
    </div>
  );
}

interface ProjectsContentProps extends CreateButtonProps {
  readonly state: GuestProjectsState;
  readonly now: Date;
  readonly onRename: (projectId: string, name: string) => void;
  readonly onDelete: (project: GuestProjectSummary) => void;
}

function ProjectsContent({
  state,
  now,
  isCreating,
  onCreate,
  onRename,
  onDelete,
}: ProjectsContentProps) {
  const t = useTranslations("editor.guest.projects");

  if (state.kind === "loading") {
    return <CardGridSkeleton view="grid" label={t("loading")} />;
  }

  if (state.projects.length === 0) {
    return <EmptyProjects isCreating={isCreating} onCreate={onCreate} />;
  }

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4 max-[420px]:grid-cols-1">
      {state.projects.map((project) => (
        <GuestProjectCard
          key={project.id}
          project={project}
          now={now}
          onRename={onRename}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}

export function GuestProjectsView({
  state,
  isCreating,
  onCreate,
  onRename,
  onDelete,
}: GuestProjectsViewProps) {
  const [now] = useState(() => new Date());
  const [deleting, setDeleting] = useState<GuestProjectSummary | null>(null);

  const handleCloseDelete = () => setDeleting(null);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-bg text-text">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-6 pb-6">
        <div className="sticky top-0 z-10 flex flex-col gap-4 bg-bg pt-6 pb-2">
          <ProjectsHeader isCreating={isCreating} onCreate={onCreate} />
          <StorageNotice state={state} />
        </div>
        <ProjectsContent
          state={state}
          now={now}
          isCreating={isCreating}
          onCreate={onCreate}
          onRename={onRename}
          onDelete={setDeleting}
        />
      </div>
      <DeleteGuestProjectDialog
        project={deleting}
        onDelete={onDelete}
        onClose={handleCloseDelete}
      />
    </div>
  );
}
