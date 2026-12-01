import { PublicGalleryProfile } from "./PublicGalleryProfile";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import type { VisibilityUpdateErrorKind } from "@/features/organizations/hooks/useOrganizationVisibility";
import { useUpdateOrganizationVisibility } from "@/features/organizations/hooks/useOrganizationVisibility";
import { cn } from "@/lib/utils";
import { buildPublicGalleryHref } from "@/config/routes";
import {
  ORGANIZATION_SLUG_MAX_LENGTH,
  normalizeOrganizationSlug,
} from "@/domain/organization-slug";
import type { OrganizationVisibility } from "@/domain/organization-visibility";
import {
  decideVisibilityUpdate,
  ORGANIZATION_DESCRIPTION_MAX_LENGTH,
  visibilityErrorField,
} from "@/domain/organization-visibility";
import { absoluteUrl, SITE_URL } from "@/config/seo";
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Link as LinkIcon,
  Lock,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";

interface PublicProfileFormProps {
  readonly organizationId: string;
  readonly organizationName: string;
  readonly initial: OrganizationVisibility;
  readonly initialSlug: string;
  readonly canManage: boolean;
}

interface Draft {
  readonly isPublic: boolean;
  readonly slug: string;
  readonly description: string;
  readonly websiteUrl: string;
}

const SLUG_PREFIX = `${new URL(SITE_URL).host}${buildPublicGalleryHref("")}`;

function toDraft(visibility: OrganizationVisibility, slug: string): Draft {
  return {
    isPublic: visibility.isPublic,
    slug,
    description: visibility.description,
    websiteUrl: visibility.websiteUrl,
  };
}

function isSameDraft(a: Draft, b: Draft): boolean {
  return (
    a.isPublic === b.isPublic &&
    a.slug === b.slug &&
    a.description === b.description &&
    a.websiteUrl === b.websiteUrl
  );
}

function FieldError({
  id,
  message,
}: {
  readonly id: string;
  readonly message: string | null;
}) {
  if (message === null) return null;
  return (
    <p id={id} role="alert" className="text-xs text-destructive">
      {message}
    </p>
  );
}

function GalleryLink({
  slug,
  isPublic,
}: {
  readonly slug: string;
  readonly isPublic: boolean;
}) {
  const t = useTranslations("organizationSettings");
  const { copy, isCopied } = useCopyToClipboard();
  const href = buildPublicGalleryHref(slug);
  const url = absoluteUrl(href, SITE_URL);

  if (!isPublic) {
    return (
      <div className="flex items-start gap-2 rounded-lg border border-dashed border-edge px-3 py-2.5 text-xs text-subtle">
        <Lock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        <p>{t("privateNotice")}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-edge bg-panel px-3 py-2.5">
      <p className="flex items-center gap-1.5 text-xs font-medium text-text">
        <span
          aria-hidden="true"
          className="size-1.5 rounded-full bg-emerald-500"
        />
        {t("galleryLive")}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <code
          title={url}
          aria-label={t("linkLabel")}
          className="min-w-0 flex-1 truncate rounded-md bg-field px-2 py-1.5 text-xs text-subtle"
        >
          {url}
        </code>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="text-xs"
          onClick={() => copy(url, t("linkCopied"))}
        >
          {isCopied ? (
            <Check aria-hidden="true" />
          ) : (
            <LinkIcon aria-hidden="true" />
          )}
          {t("copyLink")}
        </Button>
        <Button asChild variant="ghost" size="sm" className="text-xs">
          <a href={href} target="_blank" rel="noopener noreferrer">
            <ExternalLink aria-hidden="true" />
            {t("openGallery")}
          </a>
        </Button>
      </div>
    </div>
  );
}

export function PublicProfileForm({
  organizationId,
  organizationName,
  initial,
  initialSlug,
  canManage,
}: PublicProfileFormProps) {
  const t = useTranslations("organizationSettings");
  const { copy, isCopied } = useCopyToClipboard();
  const ids = useId();
  const update = useUpdateOrganizationVisibility(organizationId);

  const [draft, setDraft] = useState<Draft>(() =>
    toDraft(initial, initialSlug),
  );
  const [clientError, setClientError] =
    useState<VisibilityUpdateErrorKind | null>(null);

  const saved = toDraft(initial, initialSlug);
  const errorKind = clientError ?? update.errorKind;
  const errorField =
    errorKind === null ? null : visibilityErrorField(errorKind);
  const errorMessage = errorKind === null ? null : t(`errors.${errorKind}`);
  const slugError = errorField === "slug" ? errorMessage : null;
  const descriptionError = errorField === "description" ? errorMessage : null;
  const websiteError = errorField === "websiteUrl" ? errorMessage : null;
  const formError = errorField === "form" ? errorMessage : null;
  const isDirty = !isSameDraft(draft, saved);
  const isDisabled = !canManage || update.isPending;
  const preview = decideVisibilityUpdate(draft);
  const previewWebsite =
    preview.kind === "valid" ? preview.visibility.websiteUrl : "";
  const descriptionLength = draft.description.trim().length;
  const previewAddress = `${SLUG_PREFIX}${draft.slug}`;
  const slugUrl = absoluteUrl(buildPublicGalleryHref(draft.slug), SITE_URL);
  const fieldIds = {
    public: `${ids}-public`,
    slug: `${ids}-slug`,
    slugHint: `${ids}-slug-hint`,
    slugError: `${ids}-slug-error`,
    descriptionInput: `${ids}-description`,
    descriptionHint: `${ids}-description-hint`,
    descriptionError: `${ids}-description-error`,
    website: `${ids}-website`,
    websiteHint: `${ids}-website-hint`,
    websiteError: `${ids}-website-error`,
  };

  const change = (patch: Partial<Draft>) => {
    setClientError(null);
    update.reset();
    setDraft({ ...draft, ...patch });
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const decision = decideVisibilityUpdate(draft);
    if (decision.kind === "invalid") {
      setClientError(decision.reason);
      return;
    }
    update.save(decision.visibility);
  };

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]"
    >
      <section
        aria-labelledby={`${ids}-section`}
        className="flex flex-col gap-6"
      >
        <div className="flex flex-col gap-1">
          <h2 id={`${ids}-section`} className="text-sm font-semibold">
            {t("publicSection")}
          </h2>
          <p className="text-xs text-subtle">{t("publicSectionDescription")}</p>
        </div>

        {!canManage && (
          <Alert className="text-xs">
            <span>{t("readOnly")}</span>
          </Alert>
        )}

        <div className="flex items-start justify-between gap-4 rounded-lg border border-edge bg-panel p-4">
          <div className="flex min-w-0 flex-col gap-1">
            <Label htmlFor={fieldIds.public} className="text-sm">
              {t("publicLabel")}
            </Label>
            <p className="text-xs text-subtle">{t("publicHint")}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-2xs font-medium",
                draft.isPublic
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-field text-subtle",
              )}
            >
              {draft.isPublic ? (
                <Globe aria-hidden="true" className="size-3" />
              ) : (
                <Lock aria-hidden="true" className="size-3" />
              )}
              {draft.isPublic ? t("statusPublic") : t("statusPrivate")}
            </span>
            <Switch
              id={fieldIds.public}
              checked={draft.isPublic}
              disabled={isDisabled}
              onCheckedChange={(isPublic) => change({ isPublic })}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={fieldIds.slug} className="text-xs">
            {t("slugLabel")}
          </Label>
          <div className="flex min-w-0 items-stretch overflow-hidden rounded-md border border-input shadow-xs focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50">
            <label
              htmlFor={fieldIds.slug}
              className="flex min-w-0 flex-1 cursor-text items-stretch"
            >
              <span
                aria-hidden="true"
                className="flex max-w-[55%] shrink-0 items-center truncate border-r border-input bg-field px-2.5 text-xs text-subtle"
              >
                {SLUG_PREFIX}
              </span>
              <Input
                id={fieldIds.slug}
                value={draft.slug}
                maxLength={ORGANIZATION_SLUG_MAX_LENGTH}
                disabled={isDisabled}
                autoComplete="off"
                spellCheck={false}
                aria-invalid={slugError !== null}
                aria-describedby={`${fieldIds.slugHint} ${fieldIds.slugError}`}
                onChange={(event) =>
                  change({
                    slug: normalizeOrganizationSlug(event.target.value),
                  })
                }
                className="h-9 rounded-none border-0 text-xs shadow-none focus-visible:ring-0 md:text-xs"
              />
            </label>
            <IconButton
              aria-label={t("slugCopy")}
              className="h-9 w-9 shrink-0 rounded-none border-l border-input"
              onClick={() => copy(slugUrl, t("linkCopied"))}
            >
              {isCopied ? <Check /> : <Copy />}
            </IconButton>
          </div>
          <p id={fieldIds.slugHint} className="text-xs text-subtle">
            {t("slugHint")}
            {!draft.isPublic && ` ${t("slugPrivateHint")}`}
          </p>
          <FieldError id={fieldIds.slugError} message={slugError} />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <Label htmlFor={fieldIds.descriptionInput} className="text-xs">
              {t("descriptionLabel")}
            </Label>
            <span
              aria-hidden="true"
              className={cn(
                "text-2xs tabular-nums",
                descriptionLength > ORGANIZATION_DESCRIPTION_MAX_LENGTH
                  ? "text-destructive"
                  : "text-faint",
              )}
            >
              {t("descriptionCount", {
                count: descriptionLength,
                max: ORGANIZATION_DESCRIPTION_MAX_LENGTH,
              })}
            </span>
          </div>
          <Textarea
            id={fieldIds.descriptionInput}
            value={draft.description}
            rows={3}
            disabled={isDisabled}
            placeholder={t("descriptionPlaceholder")}
            aria-invalid={descriptionError !== null}
            aria-describedby={`${fieldIds.descriptionHint} ${fieldIds.descriptionError}`}
            onChange={(event) => change({ description: event.target.value })}
            className="max-h-48 text-xs md:text-xs"
          />
          <p id={fieldIds.descriptionHint} className="text-xs text-subtle">
            {t("descriptionHint")}
          </p>
          <FieldError
            id={fieldIds.descriptionError}
            message={descriptionError}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={fieldIds.website} className="text-xs">
            {t("websiteLabel")}
          </Label>
          <Input
            id={fieldIds.website}
            type="url"
            inputMode="url"
            value={draft.websiteUrl}
            disabled={isDisabled}
            autoComplete="url"
            spellCheck={false}
            placeholder={t("websitePlaceholder")}
            aria-invalid={websiteError !== null}
            aria-describedby={`${fieldIds.websiteHint} ${fieldIds.websiteError}`}
            onChange={(event) => change({ websiteUrl: event.target.value })}
            className="h-9 text-xs md:text-xs"
          />
          <p id={fieldIds.websiteHint} className="text-xs text-subtle">
            {t("websiteHint")}
          </p>
          <FieldError id={fieldIds.websiteError} message={websiteError} />
        </div>

        {formError !== null && (
          <Alert variant="destructive" className="text-xs">
            <span>{formError}</span>
          </Alert>
        )}

        {canManage && (
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="submit"
              size="sm"
              disabled={!isDirty || update.isPending}
              className="bg-brand text-xs text-on-brand hover:bg-brand/90"
            >
              {update.isPending ? t("saving") : t("save")}
            </Button>
            {isDirty && (
              <p role="status" className="text-xs text-subtle">
                {t("unsavedChanges")}
              </p>
            )}
          </div>
        )}
      </section>

      <aside className="flex flex-col gap-3 lg:sticky lg:top-24 lg:self-start">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-xs font-semibold">{t("previewTitle")}</h2>
          <p className="text-xs text-subtle">{t("previewHint")}</p>
        </div>
        <div
          aria-hidden="true"
          className={cn(
            "overflow-hidden rounded-xl border border-edge bg-bg transition-opacity motion-reduce:transition-none",
            !draft.isPublic && "opacity-60",
          )}
        >
          <div className="flex items-center gap-1.5 border-b border-edge bg-panel px-3 py-2">
            <span className="size-2 rounded-full bg-edge" />
            <span className="size-2 rounded-full bg-edge" />
            <span className="size-2 rounded-full bg-edge" />
            <span className="ml-2 min-w-0 truncate text-2xs text-faint">
              {previewAddress}
            </span>
          </div>
          <div className="flex flex-col gap-4 p-4">
            <PublicGalleryProfile
              profile={{
                name: organizationName,
                description: draft.description.trim(),
                websiteUrl: previewWebsite,
              }}
              projectCount={null}
              emptyDescription={t("previewEmptyDescription")}
              isCompact
              actions={null}
            />
            <div className="grid grid-cols-2 gap-2">
              <span className="aspect-[16/10] rounded-md bg-field" />
              <span className="aspect-[16/10] rounded-md bg-field" />
              <span className="aspect-[16/10] rounded-md bg-field" />
              <span className="aspect-[16/10] rounded-md bg-field" />
            </div>
          </div>
        </div>
        <GalleryLink
          slug={initial.slug ?? draft.slug}
          isPublic={initial.isPublic}
        />
      </aside>
    </form>
  );
}
