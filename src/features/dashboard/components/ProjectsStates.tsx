import { renderTruncatedName } from "@/components/truncated-rich-name";
import { Button } from "@/components/ui/button";
import type {
  ProjectsStatus,
  ProjectsViewMode,
} from "@/features/dashboard/utils/project-list";
import { LayoutDashboard, Plus } from "lucide-react";
import { OrganizationNotFoundState } from "@/features/organizations";
import { ProjectsErrorState } from "./ProjectsErrorState";
import { ProjectsLoadingState } from "./ProjectsLoadingState";
import { useTranslations } from "next-intl";

interface ProjectsStatesProps {
  readonly status: ProjectsStatus;
  readonly view: ProjectsViewMode;
  readonly query: string;
  readonly organizationName: string | null;
  readonly canCreate: boolean;
  readonly onRetry: () => void;
  readonly onCreate: () => void;
  readonly onClearSearch: () => void;
}

function EmptyProjectsTitle({
  organizationName,
  canCreate,
}: {
  readonly organizationName: string | null;
  readonly canCreate: boolean;
}) {
  const t = useTranslations("dashboard.empty");
  if (!canCreate || organizationName === null) {
    return <p className="text-sm font-semibold">{t("title")}</p>;
  }
  return (
    <p className="text-sm font-semibold" title={organizationName}>
      {t.rich("titleIn", {
        name: organizationName,
        organization: renderTruncatedName,
      })}
    </p>
  );
}

function EmptyProjectsState({
  organizationName,
  canCreate,
  onCreate,
}: Pick<ProjectsStatesProps, "organizationName" | "canCreate" | "onCreate">) {
  const t = useTranslations("dashboard.empty");
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-field">
        <LayoutDashboard aria-hidden="true" className="size-5 text-faint" />
      </span>
      <div className="flex flex-col gap-1">
        <EmptyProjectsTitle
          organizationName={organizationName}
          canCreate={canCreate}
        />
        <p className="text-xs text-subtle">
          {canCreate ? t("createFirst") : t("willShowUp")}
        </p>
      </div>
      {canCreate && (
        <Button
          type="button"
          size="sm"
          className="bg-brand text-xs text-on-brand hover:bg-brand/90"
          onClick={onCreate}
        >
          <Plus aria-hidden="true" />
          {t("newProject")}
        </Button>
      )}
    </div>
  );
}

function NoResultsState({
  query,
  onClearSearch,
}: Pick<ProjectsStatesProps, "query" | "onClearSearch">) {
  const t = useTranslations("dashboard.empty");
  return (
    <div className="flex flex-col items-center gap-2 py-16 text-center">
      <p className="text-xs text-subtle">
        {t("noMatch", { query: query.trim() })}
      </p>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-xs"
        onClick={onClearSearch}
      >
        {t("clearSearch")}
      </Button>
    </div>
  );
}

export function ProjectsStates({
  status,
  view,
  query,
  organizationName,
  canCreate,
  onRetry,
  onCreate,
  onClearSearch,
}: ProjectsStatesProps) {
  return (
    <>
      {status === "loading" && <ProjectsLoadingState view={view} />}
      {status === "error" && <ProjectsErrorState onRetry={onRetry} />}
      {status === "not-found" && <OrganizationNotFoundState />}
      {status === "empty" && (
        <EmptyProjectsState
          organizationName={organizationName}
          canCreate={canCreate}
          onCreate={onCreate}
        />
      )}
      {status === "no-results" && (
        <NoResultsState query={query} onClearSearch={onClearSearch} />
      )}
    </>
  );
}
