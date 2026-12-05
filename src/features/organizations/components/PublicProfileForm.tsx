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
import { useFormatter, useTranslations } from "next-intl";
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

function PrivateGalleryNotice() {
  const t = useTranslations("organizationSettings");
  return (
    <div className="flex items-start gap-2 rounded-lg border border-dashed border-edge px-3 py-2.5 text-xs text-subtle">
      <Lock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
      <p>{t("privateNotice")}</p>
    </div>
  );
}

function LiveLinkActions({
  url,
  href,
}: {
  readonly url: string;
  readonly href: string;
}) {
  const t = useTranslations("organizationSettings");
  const { copy, isCopied } = useCopyToClipboard();

  const handleCopy = () => copy(url, t("linkCopied"));

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="text-xs"
        onClick={handleCopy}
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
    </>
  );
}

function LiveGalleryLink({ slug }: { readonly slug: string }) {
  const t = useTranslations("organizationSettings");
  const href = buildPublicGalleryHref(slug);
  const url = absoluteUrl(href, SITE_URL);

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
        <LiveLinkActions url={url} href={href} />
      </div>
    </div>
  );
}

function GalleryLink({
  slug,
  isPublic,
}: {
  readonly slug: string;
  readonly isPublic: boolean;
}) {
  if (!isPublic) return <PrivateGalleryNotice />;
  return <LiveGalleryLink slug={slug} />;
}

interface FieldIds {
  readonly section: string;
  readonly public: string;
  readonly slug: string;
  readonly slugHint: string;
  readonly slugError: string;
  readonly descriptionInput: string;
  readonly descriptionHint: string;
  readonly descriptionError: string;
  readonly website: string;
  readonly websiteHint: string;
  readonly websiteError: string;
}

function buildFieldIds(ids: string): FieldIds {
  return {
    section: `${ids}-section`,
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
}

interface FieldErrors {
  readonly slug: string | null;
  readonly description: string | null;
  readonly website: string | null;
  readonly form: string | null;
}

function useFieldErrors(
  errorKind: VisibilityUpdateErrorKind | null,
  availableAt: string | null,
): FieldErrors {
  const t = useTranslations("organizationSettings");
  const format = useFormatter();
  const field = errorKind === null ? null : visibilityErrorField(errorKind);
  const date =
    availableAt === null
      ? ""
      : format.dateTime(new Date(availableAt), { dateStyle: "medium" });
  const message =
    errorKind === null ? null : t(`errors.${errorKind}`, { date });
  return {
    slug: field === "slug" ? message : null,
    description: field === "description" ? message : null,
    website: field === "websiteUrl" ? message : null,
    form: field === "form" ? message : null,
  };
}

function usePublicProfileDraft(
  organizationId: string,
  initial: OrganizationVisibility,
  initialSlug: string,
) {
  const update = useUpdateOrganizationVisibility(organizationId);
  const [draft, setDraft] = useState<Draft>(() =>
    toDraft(initial, initialSlug),
  );
  const [clientError, setClientError] =
    useState<VisibilityUpdateErrorKind | null>(null);

  const change = (patch: Partial<Draft>) => {
    setClientError(null);
    update.reset();
    setDraft({ ...draft, ...patch });
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const decision = decideVisibilityUpdate(draft, initial.slug);
    if (decision.kind === "invalid") {
      setClientError(decision.reason);
      return;
    }
    update.save({
      isPublic: decision.visibility.isPublic,
      slug: decision.visibility.slug,
      description: decision.visibility.description,
      websiteUrl: decision.visibility.websiteUrl,
    });
  };

  return {
    draft,
    change,
    handleSubmit,
    isPending: update.isPending,
    errorKind: clientError ?? update.errorKind,
    errorAvailableAt: update.errorAvailableAt,
    isDirty: !isSameDraft(draft, toDraft(initial, initialSlug)),
  };
}

interface DraftFieldBaseProps {
  readonly draft: Draft;
  readonly ids: FieldIds;
  readonly isDisabled: boolean;
  readonly onChange: (patch: Partial<Draft>) => void;
}

interface DraftFieldProps extends DraftFieldBaseProps {
  readonly error: string | null;
}

function VisibilityBadge({ isPublic }: { readonly isPublic: boolean }) {
  const t = useTranslations("organizationSettings");
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-2xs font-medium",
        isPublic
          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
          : "bg-field text-subtle",
      )}
    >
      {isPublic ? (
        <Globe aria-hidden="true" className="size-3" />
      ) : (
        <Lock aria-hidden="true" className="size-3" />
      )}
      {isPublic ? t("statusPublic") : t("statusPrivate")}
    </span>
  );
}

function PublicToggleRow({
  draft,
  ids,
  isDisabled,
  onChange,
}: DraftFieldBaseProps) {
  const t = useTranslations("organizationSettings");
  const handleToggle = (isPublic: boolean) => onChange({ isPublic });

  return (
    <div className="flex items-start justify-between gap-4 rounded-lg border border-edge bg-panel p-4">
      <div className="flex min-w-0 flex-col gap-1">
        <Label htmlFor={ids.public} className="text-sm">
          {t("publicLabel")}
        </Label>
        <p className="text-xs text-subtle">{t("publicHint")}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <VisibilityBadge isPublic={draft.isPublic} />
        <Switch
          id={ids.public}
          checked={draft.isPublic}
          disabled={isDisabled}
          onCheckedChange={handleToggle}
        />
      </div>
    </div>
  );
}

function SlugInput({
  draft,
  ids,
  error,
  isDisabled,
  onChange,
}: DraftFieldProps) {
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ slug: normalizeOrganizationSlug(event.target.value) });

  return (
    <label
      htmlFor={ids.slug}
      className="flex min-w-0 flex-1 cursor-text items-stretch"
    >
      <span
        aria-hidden="true"
        className="flex max-w-[55%] shrink-0 items-center truncate border-r border-input bg-field px-2.5 text-xs text-subtle"
      >
        {SLUG_PREFIX}
      </span>
      <Input
        id={ids.slug}
        value={draft.slug}
        maxLength={ORGANIZATION_SLUG_MAX_LENGTH}
        disabled={isDisabled}
        autoComplete="off"
        spellCheck={false}
        aria-invalid={error !== null}
        aria-describedby={`${ids.slugHint} ${ids.slugError}`}
        onChange={handleChange}
        className="h-9 rounded-none border-0 text-xs shadow-none focus-visible:ring-0 md:text-xs"
      />
    </label>
  );
}

function CooldownHint({
  availableAt,
}: {
  readonly availableAt: string | null;
}) {
  const t = useTranslations("organizationSettings");
  const format = useFormatter();
  if (availableAt === null) return null;
  return (
    <p role="status" className="text-xs text-subtle">
      {t("slugCooldownHint", {
        date: format.dateTime(new Date(availableAt), { dateStyle: "medium" }),
      })}
    </p>
  );
}

function SlugField(
  props: DraftFieldProps & { readonly availableAt: string | null },
) {
  const t = useTranslations("organizationSettings");
  const { copy, isCopied } = useCopyToClipboard();
  const { draft, ids, error, availableAt } = props;
  const slugUrl = absoluteUrl(buildPublicGalleryHref(draft.slug), SITE_URL);

  const handleCopy = () => copy(slugUrl, t("linkCopied"));

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={ids.slug} className="text-xs">
        {t("slugLabel")}
      </Label>
      <div className="flex min-w-0 items-stretch overflow-hidden rounded-md border border-input shadow-xs focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50">
        <SlugInput {...props} />
        <IconButton
          aria-label={t("slugCopy")}
          className="h-9 w-9 shrink-0 rounded-none border-l border-input"
          onClick={handleCopy}
        >
          {isCopied ? <Check /> : <Copy />}
        </IconButton>
      </div>
      <p id={ids.slugHint} className="text-xs text-subtle">
        {t("slugHint")}
        {!draft.isPublic && ` ${t("slugPrivateHint")}`}
        {` ${t("slugChangeHint")}`}
      </p>
      <CooldownHint availableAt={availableAt} />
      <FieldError id={ids.slugError} message={error} />
    </div>
  );
}

function DescriptionCounter({ length }: { readonly length: number }) {
  const t = useTranslations("organizationSettings");
  return (
    <span
      aria-hidden="true"
      className={cn(
        "text-2xs tabular-nums",
        length > ORGANIZATION_DESCRIPTION_MAX_LENGTH
          ? "text-destructive"
          : "text-faint",
      )}
    >
      {t("descriptionCount", {
        count: length,
        max: ORGANIZATION_DESCRIPTION_MAX_LENGTH,
      })}
    </span>
  );
}

function DescriptionField({
  draft,
  ids,
  error,
  isDisabled,
  onChange,
}: DraftFieldProps) {
  const t = useTranslations("organizationSettings");
  const length = draft.description.trim().length;

  const handleChange = (event: React.ChangeEvent<HTMLTextAreaElement>) =>
    onChange({ description: event.target.value });

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={ids.descriptionInput} className="text-xs">
          {t("descriptionLabel")}
        </Label>
        <DescriptionCounter length={length} />
      </div>
      <Textarea
        id={ids.descriptionInput}
        value={draft.description}
        rows={3}
        disabled={isDisabled}
        placeholder={t("descriptionPlaceholder")}
        aria-invalid={error !== null}
        aria-describedby={`${ids.descriptionHint} ${ids.descriptionError}`}
        onChange={handleChange}
        className="max-h-48 text-xs md:text-xs"
      />
      <p id={ids.descriptionHint} className="text-xs text-subtle">
        {t("descriptionHint")}
      </p>
      <FieldError id={ids.descriptionError} message={error} />
    </div>
  );
}

function WebsiteField({
  draft,
  ids,
  error,
  isDisabled,
  onChange,
}: DraftFieldProps) {
  const t = useTranslations("organizationSettings");

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ websiteUrl: event.target.value });

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={ids.website} className="text-xs">
        {t("websiteLabel")}
      </Label>
      <Input
        id={ids.website}
        type="url"
        inputMode="url"
        value={draft.websiteUrl}
        disabled={isDisabled}
        autoComplete="url"
        spellCheck={false}
        placeholder={t("websitePlaceholder")}
        aria-invalid={error !== null}
        aria-describedby={`${ids.websiteHint} ${ids.websiteError}`}
        onChange={handleChange}
        className="h-9 text-xs md:text-xs"
      />
      <p id={ids.websiteHint} className="text-xs text-subtle">
        {t("websiteHint")}
      </p>
      <FieldError id={ids.websiteError} message={error} />
    </div>
  );
}

interface SaveRowProps {
  readonly isDirty: boolean;
  readonly isPending: boolean;
}

function SaveRow({ isDirty, isPending }: SaveRowProps) {
  const t = useTranslations("organizationSettings");
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        type="submit"
        size="sm"
        disabled={!isDirty || isPending}
        className="bg-brand text-xs text-on-brand hover:bg-brand/90"
      >
        {isPending ? t("saving") : t("save")}
      </Button>
      {isDirty && (
        <p role="status" className="text-xs text-subtle">
          {t("unsavedChanges")}
        </p>
      )}
    </div>
  );
}

interface ProfilePreviewProps {
  readonly draft: Draft;
  readonly organizationName: string;
  readonly initial: OrganizationVisibility;
}

function PreviewAddressBar({ address }: { readonly address: string }) {
  return (
    <div className="flex items-center gap-1.5 border-b border-edge bg-panel px-3 py-2">
      <span className="size-2 rounded-full bg-edge" />
      <span className="size-2 rounded-full bg-edge" />
      <span className="size-2 rounded-full bg-edge" />
      <span className="ml-2 min-w-0 truncate text-2xs text-faint">
        {address}
      </span>
    </div>
  );
}

function PreviewPlaceholders() {
  return (
    <div className="grid grid-cols-2 gap-2">
      <span className="aspect-[16/10] rounded-md bg-field" />
      <span className="aspect-[16/10] rounded-md bg-field" />
      <span className="aspect-[16/10] rounded-md bg-field" />
      <span className="aspect-[16/10] rounded-md bg-field" />
    </div>
  );
}

function PreviewFrame({
  draft,
  currentSlug,
  organizationName,
}: {
  readonly draft: Draft;
  readonly currentSlug: string | null;
  readonly organizationName: string;
}) {
  const t = useTranslations("organizationSettings");
  const preview = decideVisibilityUpdate(draft, currentSlug);
  const previewWebsite =
    preview.kind === "valid" ? preview.visibility.websiteUrl : "";

  return (
    <div
      aria-hidden="true"
      className={cn(
        "overflow-hidden rounded-xl border border-edge bg-bg transition-opacity motion-reduce:transition-none",
        !draft.isPublic && "opacity-60",
      )}
    >
      <PreviewAddressBar address={`${SLUG_PREFIX}${draft.slug}`} />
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
        <PreviewPlaceholders />
      </div>
    </div>
  );
}

function ProfilePreview({
  draft,
  organizationName,
  initial,
}: ProfilePreviewProps) {
  const t = useTranslations("organizationSettings");
  return (
    <aside className="flex flex-col gap-3 lg:sticky lg:top-24 lg:self-start">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-xs font-semibold">{t("previewTitle")}</h2>
        <p className="text-xs text-subtle">{t("previewHint")}</p>
      </div>
      <PreviewFrame
        draft={draft}
        currentSlug={initial.slug}
        organizationName={organizationName}
      />
      <GalleryLink
        slug={initial.slug ?? draft.slug}
        isPublic={initial.isPublic}
      />
    </aside>
  );
}

function SectionHeader({ id }: { readonly id: string }) {
  const t = useTranslations("organizationSettings");
  return (
    <div className="flex flex-col gap-1">
      <h2 id={id} className="text-sm font-semibold">
        {t("publicSection")}
      </h2>
      <p className="text-xs text-subtle">{t("publicSectionDescription")}</p>
    </div>
  );
}

interface ProfileFieldsSectionProps {
  readonly fieldProps: DraftFieldBaseProps;
  readonly errors: FieldErrors;
  readonly canManage: boolean;
  readonly isDirty: boolean;
  readonly isPending: boolean;
  readonly availableAt: string | null;
}

function ProfileFieldsSection({
  fieldProps,
  errors,
  canManage,
  isDirty,
  isPending,
  availableAt,
}: ProfileFieldsSectionProps) {
  const t = useTranslations("organizationSettings");
  return (
    <section
      aria-labelledby={fieldProps.ids.section}
      className="flex flex-col gap-6"
    >
      <SectionHeader id={fieldProps.ids.section} />
      {!canManage && (
        <Alert className="text-xs">
          <span>{t("readOnly")}</span>
        </Alert>
      )}
      <PublicToggleRow {...fieldProps} />
      <SlugField
        {...fieldProps}
        error={errors.slug}
        availableAt={availableAt}
      />
      <DescriptionField {...fieldProps} error={errors.description} />
      <WebsiteField {...fieldProps} error={errors.website} />
      {errors.form !== null && (
        <Alert variant="destructive" className="text-xs">
          <span>{errors.form}</span>
        </Alert>
      )}
      {canManage && <SaveRow isDirty={isDirty} isPending={isPending} />}
    </section>
  );
}

export function PublicProfileForm({
  organizationId,
  organizationName,
  initial,
  initialSlug,
  canManage,
}: PublicProfileFormProps) {
  const id = useId();
  const form = usePublicProfileDraft(organizationId, initial, initialSlug);
  const errors = useFieldErrors(form.errorKind, form.errorAvailableAt);

  const fieldProps = {
    draft: form.draft,
    ids: buildFieldIds(id),
    isDisabled: !canManage || form.isPending,
    onChange: form.change,
  };

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit}
      className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]"
    >
      <ProfileFieldsSection
        fieldProps={fieldProps}
        errors={errors}
        canManage={canManage}
        isDirty={form.isDirty}
        isPending={form.isPending}
        availableAt={initial.slugChangeAvailableAt}
      />
      <ProfilePreview
        draft={form.draft}
        organizationName={organizationName}
        initial={initial}
      />
    </form>
  );
}
