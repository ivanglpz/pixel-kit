import { OrganizationNameSection } from "./OrganizationNameSection";
import {
  buildFieldIds,
  ProfileFieldsSection,
  ProfilePreview,
  toDraft,
  useFieldErrors,
  type Draft,
} from "./PublicGallerySection";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  decideSettingsSave,
  isSameGalleryDraft,
} from "@/domain/organization-settings";
import type { OrganizationVisibility } from "@/domain/organization-visibility";
import { validateOrganizationName } from "@/domain/organizations";
import type { VisibilityUpdateErrorKind } from "@/features/organizations/hooks/useOrganizationVisibility";
import { useSaveOrganizationSettings } from "@/features/organizations/hooks/useSaveOrganizationSettings";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";

interface OrganizationSettingsFormProps {
  readonly organizationId: string;
  readonly organizationName: string;
  readonly initial: OrganizationVisibility;
  readonly initialSlug: string;
  readonly canManage: boolean;
}

function useDraftState({
  organizationName,
  initial,
  initialSlug,
}: OrganizationSettingsFormProps) {
  const [suggestedSlug] = useState(initialSlug);
  const [name, setName] = useState(organizationName);
  const [gallery, setGallery] = useState<Draft>(() =>
    toDraft(initial, initial.slug ?? suggestedSlug),
  );
  const [clientError, setClientError] =
    useState<VisibilityUpdateErrorKind | null>(null);

  return {
    name,
    setName,
    gallery,
    setGallery,
    clientError,
    setClientError,
    savedGallery: toDraft(initial, initial.slug ?? suggestedSlug),
  };
}

type DraftState = Readonly<ReturnType<typeof useDraftState>>;
type Saver = Readonly<ReturnType<typeof useSaveOrganizationSettings>>;

function deriveStatus(
  state: DraftState,
  organizationName: string,
): {
  readonly isNameInvalid: boolean;
  readonly isNameDirty: boolean;
  readonly isDirty: boolean;
  readonly previewName: string;
} {
  const validation = validateOrganizationName(state.name);
  const isNameDirty = state.name.trim() !== organizationName;
  return {
    isNameInvalid: validation.kind === "invalid",
    isNameDirty,
    isDirty:
      isNameDirty || !isSameGalleryDraft(state.gallery, state.savedGallery),
    previewName:
      validation.kind === "valid" ? validation.name : organizationName,
  };
}

async function submitSettings(
  props: OrganizationSettingsFormProps,
  state: DraftState,
  saver: Saver,
) {
  const decision = decideSettingsSave({
    name: state.name,
    savedName: props.organizationName,
    gallery: state.gallery,
    savedGallery: state.savedGallery,
    currentSlug: props.initial.slug,
  });
  if (decision.kind === "invalid-gallery") {
    state.setClientError(decision.reason);
    return;
  }
  if (decision.kind !== "ready") return;
  const outcome = await saver.save({
    name: decision.name,
    gallery: decision.gallery,
  });
  if (outcome.organization !== null) state.setName(outcome.organization.name);
  const saved = outcome.gallery;
  if (saved === null) return;
  state.setGallery((current) => toDraft(saved, saved.slug ?? current.slug));
}

function useSettingsDraft(props: OrganizationSettingsFormProps) {
  const saver = useSaveOrganizationSettings(props.organizationId);
  const state = useDraftState(props);
  const status = deriveStatus(state, props.organizationName);

  const changeName = (event: React.ChangeEvent<HTMLInputElement>) => {
    saver.resetName();
    state.setName(event.target.value);
  };

  const changeGallery = (patch: Partial<Draft>) => {
    state.setClientError(null);
    saver.resetGallery();
    state.setGallery({ ...state.gallery, ...patch });
  };

  const submit = () => submitSettings(props, state, saver);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!saver.isPending) void submit();
  };

  return {
    ...status,
    name: state.name,
    gallery: state.gallery,
    isPending: saver.isPending,
    canSave: status.isDirty && !status.isNameInvalid && !saver.isPending,
    nameErrorKind: saver.nameErrorKind,
    galleryErrorKind: state.clientError ?? saver.galleryErrorKind,
    galleryErrorAvailableAt: saver.galleryErrorAvailableAt,
    changeName,
    changeGallery,
    handleSubmit,
    retry: submit,
  };
}

function SaveFailure({
  message,
  onRetry,
}: {
  readonly message: string;
  readonly onRetry: () => void;
}) {
  const t = useTranslations("organizationSettings");
  return (
    <Alert
      variant="destructive"
      className="flex items-center justify-between gap-3 text-xs"
    >
      <span>{message}</span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="text-xs text-text"
        onClick={onRetry}
      >
        {t("tryAgain")}
      </Button>
    </Alert>
  );
}

function SaveRow({
  isDirty,
  canSave,
  isPending,
}: {
  readonly isDirty: boolean;
  readonly canSave: boolean;
  readonly isPending: boolean;
}) {
  const t = useTranslations("organizationSettings");
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        type="submit"
        size="sm"
        disabled={!canSave}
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

type SettingsDraft = Readonly<ReturnType<typeof useSettingsDraft>>;

function SaveFailures({
  form,
  formError,
}: {
  readonly form: SettingsDraft;
  readonly formError: string | null;
}) {
  const t = useTranslations("organizationSettings");
  const handleRetry = () => void form.retry();
  return (
    <>
      {form.nameErrorKind === "failed" && (
        <SaveFailure message={t("renameFailed")} onRetry={handleRetry} />
      )}
      {formError !== null && (
        <SaveFailure message={formError} onRetry={handleRetry} />
      )}
    </>
  );
}

function SaveFooter({
  form,
  canManage,
  formError,
}: {
  readonly form: SettingsDraft;
  readonly canManage: boolean;
  readonly formError: string | null;
}) {
  return (
    <>
      <SaveFailures form={form} formError={formError} />
      {canManage && (
        <SaveRow
          isDirty={form.isDirty}
          canSave={form.canSave}
          isPending={form.isPending}
        />
      )}
    </>
  );
}

function SettingsFields({
  props,
  form,
}: {
  readonly props: OrganizationSettingsFormProps;
  readonly form: SettingsDraft;
}) {
  const id = useId();
  const errors = useFieldErrors(
    form.galleryErrorKind,
    form.galleryErrorAvailableAt,
  );
  const isDisabled = !props.canManage || form.isPending;

  return (
    <div className="flex flex-col gap-8">
      <OrganizationNameSection
        draft={form.name}
        showError={form.isNameInvalid && form.isNameDirty}
        isDisabled={isDisabled}
        onChange={form.changeName}
      />
      <ProfileFieldsSection
        fieldProps={{
          draft: form.gallery,
          ids: buildFieldIds(id),
          isDisabled,
          onChange: form.changeGallery,
        }}
        errors={errors}
        canManage={props.canManage}
        availableAt={props.initial.slugChangeAvailableAt}
      />
      <SaveFooter
        form={form}
        canManage={props.canManage}
        formError={errors.form}
      />
    </div>
  );
}

export function OrganizationSettingsForm(props: OrganizationSettingsFormProps) {
  const form = useSettingsDraft(props);

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit}
      className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]"
    >
      <SettingsFields props={props} form={form} />
      <ProfilePreview
        draft={form.gallery}
        organizationName={form.previewName}
        initial={props.initial}
      />
    </form>
  );
}
