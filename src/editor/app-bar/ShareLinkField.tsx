import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { canManageProjects } from "@/domain/organization-permissions";
import { useOrganizationRole } from "@/features/organizations";
import { projectSharePathOf } from "@/domain/share-paths";
import {
  checkShareSlug,
  SHARE_SLUG_MAX_LENGTH,
  type ShareSlugError,
} from "@/domain/share-slug";
import type { ProjectSlugReason } from "@/editor/services/project-document";
import { useProject } from "@/editor/hooks/project/useProject";
import {
  readRejection,
  useSetProjectSlug,
} from "@/editor/hooks/project/useSetProjectSlug";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useStore } from "@/hooks/useStore";
import { createListeners, type ExternalStore } from "@/lib/store";

interface ShareLinkFieldProps {
  readonly projectId: string;
}

interface ShareLinkInputProps extends ShareLinkFieldProps {
  readonly savedSlug: string;
  readonly organizationSlug: string;
  readonly canEdit: boolean;
}

const HOST_STORE: ExternalStore<string> = {
  subscribe: createListeners({ storageEvents: false }).subscribe,
  getSnapshot: () => window.location.host,
  getServerSnapshot: () => "",
};

function useSlugDraft(projectId: string, savedSlug: string) {
  const setSlug = useSetProjectSlug();
  const [draft, setDraft] = useState(savedSlug);
  const [localReason, setLocalReason] = useState<ShareSlugError | null>(null);

  const change = (value: string) => {
    setDraft(value);
    setLocalReason(null);
    setSlug.reset();
  };

  const commit = () => {
    const check = checkShareSlug("project", draft);
    if (check.kind === "invalid") return setLocalReason(check.reason);
    setLocalReason(null);
    if (check.slug === savedSlug) return setDraft(savedSlug);
    setSlug.save(
      { _id: projectId, slug: check.slug },
      {
        onError: (error) => {
          if (readRejection(error) === null) setDraft(savedSlug);
        },
      },
    );
  };

  return {
    draft,
    change,
    commit,
    isPending: setSlug.isPending,
    reason: localReason ?? setSlug.reason,
  };
}

interface SlugFeedbackProps {
  readonly organizationSlug: string;
  readonly savedSlug: string;
  readonly reason: ProjectSlugReason | null;
}

function SlugFeedback({
  organizationSlug,
  savedSlug,
  reason,
}: SlugFeedbackProps) {
  const t = useTranslations("editor.settings");
  const host = useStore(HOST_STORE);
  return (
    <>
      <p id="project-settings-slug-hint" className="text-xs text-subtle">
        {t("slugHint")}
      </p>
      <p className="truncate text-xs text-subtle" dir="ltr">
        {host}
        {projectSharePathOf({
          kind: "slug",
          organizationSlug,
          projectSlug: savedSlug,
        })}
      </p>
      {reason !== null && (
        <p role="alert" className="text-xs text-destructive">
          {t(`slugErrors.${reason}`)}
        </p>
      )}
    </>
  );
}

function ShareLinkInput({
  projectId,
  savedSlug,
  organizationSlug,
  canEdit,
}: ShareLinkInputProps) {
  const t = useTranslations("editor.settings");
  const { draft, change, commit, isPending, reason } = useSlugDraft(
    projectId,
    savedSlug,
  );

  return (
    <div className="grid gap-2">
      <Label htmlFor="project-settings-slug">{t("slugLabel")}</Label>
      <Input
        id="project-settings-slug"
        value={draft}
        disabled={isPending}
        readOnly={!canEdit}
        maxLength={SHARE_SLUG_MAX_LENGTH.project}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        aria-invalid={reason !== null}
        aria-describedby="project-settings-slug-hint"
        onChange={(event) => change(event.target.value)}
        onBlur={canEdit ? commit : undefined}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
      />
      <SlugFeedback
        organizationSlug={organizationSlug}
        savedSlug={savedSlug}
        reason={reason}
      />
    </div>
  );
}

export function ShareLinkField({ projectId }: ShareLinkFieldProps) {
  const project = useProject(projectId);
  const role = useOrganizationRole(
    project.data === undefined ? null : project.data.summary.organization,
  );
  const summary = project.data?.summary;

  if (
    summary === undefined ||
    summary.slug === null ||
    summary.organizationSlug === null
  ) {
    return null;
  }
  return (
    <ShareLinkInput
      key={summary.slug}
      projectId={projectId}
      savedSlug={summary.slug}
      organizationSlug={summary.organizationSlug}
      canEdit={canManageProjects(role)}
    />
  );
}
