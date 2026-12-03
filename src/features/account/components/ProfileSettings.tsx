import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  useRemoveAvatar,
  useUpdateProfile,
  useUploadAvatar,
} from "@/features/account/hooks/useAccount";
import { prepareAvatarFile } from "@/features/account/utils/prepare-avatar";
import { useUser, type UserProfile } from "@/features/account/hooks/useUser";
import {
  ACCOUNT_LIMITS,
  validateAvatarFile,
  validateFullName,
} from "@/domain/account";
import { Loader2, Lock } from "lucide-react";
import { useRevokeObjectUrl } from "@/hooks/useRevokeObjectUrl";
import { useState } from "react";
import { toast } from "sonner";
import { AvatarField } from "./AvatarField";
import { useTranslations } from "next-intl";

interface PickedPhoto {
  readonly file: File;
  readonly url: string;
}

interface ProfileSettingsProps {
  readonly onDirtyChange: (isDirty: boolean) => void;
  readonly onManageAccounts: () => void;
}

function isProfileDirty(
  profile: UserProfile,
  draftName: string | null,
  picked: PickedPhoto | null,
): boolean {
  const isNameChanged =
    draftName !== null && draftName.trim() !== profile.fullName;
  return isNameChanged || picked !== null;
}

function ProfileSkeleton() {
  const t = useTranslations("settings.profile");
  return (
    <div
      role="status"
      className="flex flex-col gap-6 animate-pulse motion-reduce:animate-none"
    >
      <span className="sr-only">{t("loading")}</span>
      <div className="size-18 rounded-full bg-field" />
      <div className="h-9 max-w-sm rounded-md bg-field" />
      <div className="h-9 max-w-sm rounded-md bg-field" />
    </div>
  );
}

function usePickedPhoto(
  profile: UserProfile | null,
  draftName: string | null,
  onDirtyChange: (isDirty: boolean) => void,
) {
  const [picked, setPicked] = useState<PickedPhoto | null>(null);
  const [hasAvatarError, setHasAvatarError] = useState(false);
  const [isPreparingPhoto, setIsPreparingPhoto] = useState(false);

  const pickPhoto = async (selectedFile: File) => {
    setIsPreparingPhoto(true);
    const file = await prepareAvatarFile(selectedFile);
    setIsPreparingPhoto(false);
    const isInvalid = validateAvatarFile(file) !== null;
    setHasAvatarError(isInvalid);
    if (isInvalid || profile === null) return;
    const nextPicked = { file, url: URL.createObjectURL(file) };
    setPicked(nextPicked);
    onDirtyChange(isProfileDirty(profile, draftName, nextPicked));
  };

  const handlePickPhoto = (file: File) => {
    void pickPhoto(file);
  };

  return {
    picked,
    setPicked,
    hasAvatarError,
    setHasAvatarError,
    isPreparingPhoto,
    handlePickPhoto,
  };
}

function useProfileDraft(
  profile: UserProfile | null,
  onDirtyChange: (isDirty: boolean) => void,
) {
  const [draftName, setDraftName] = useState<string | null>(null);
  const photo = usePickedPhoto(profile, draftName, onDirtyChange);

  const handleNameChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (profile === null) return;
    setDraftName(event.target.value);
    onDirtyChange(isProfileDirty(profile, event.target.value, photo.picked));
  };

  const handleRemovePhoto = (removeStored: () => void) => {
    photo.setHasAvatarError(false);
    if (photo.picked === null) {
      removeStored();
      return;
    }
    photo.setPicked(null);
    if (profile !== null)
      onDirtyChange(isProfileDirty(profile, draftName, null));
  };

  const handleDiscard = () => {
    setDraftName(null);
    photo.setPicked(null);
    photo.setHasAvatarError(false);
    onDirtyChange(false);
  };

  return {
    draftName,
    photo,
    handleNameChange,
    handleRemovePhoto,
    handleDiscard,
  };
}

interface ProfileSaveInput {
  readonly profile: UserProfile | null;
  readonly draftName: string | null;
  readonly picked: PickedPhoto | null;
  readonly onSaved: () => void;
}

function useProfileSave({
  profile,
  draftName,
  picked,
  onSaved,
}: ProfileSaveInput) {
  const t = useTranslations("settings.profile");
  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadAvatar();

  const isSaving = updateProfile.isPending || uploadAvatar.isPending;

  const save = () => {
    if (profile === null) return;
    const nextName = (draftName ?? profile.fullName).trim();

    const finishSave = () => {
      toast.success(t("updated"));
      onSaved();
    };
    const savePhoto = () => {
      if (picked === null) {
        finishSave();
        return;
      }
      uploadAvatar.mutate(picked.file, { onSuccess: finishSave });
    };

    if (nextName === profile.fullName) {
      savePhoto();
      return;
    }
    updateProfile.mutate({ fullName: nextName }, { onSuccess: savePhoto });
  };

  return { save, isSaving, hasSaveError: updateProfile.isError };
}

function deriveProfileState(
  profile: UserProfile | null,
  draftName: string | null,
  picked: PickedPhoto | null,
  isSaving: boolean,
) {
  const nameError = draftName === null ? null : validateFullName(draftName);
  const isDirty =
    profile !== null && isProfileDirty(profile, draftName, picked);
  const canSave = isDirty && nameError === null && !isSaving;
  const canRemovePhoto =
    picked !== null || (profile !== null && profile.photoUrl !== null);
  return { nameError, isDirty, canSave, canRemovePhoto };
}

function useProfileSaving(
  profile: UserProfile | null,
  draft: {
    readonly draftName: string | null;
    readonly photo: { readonly picked: PickedPhoto | null };
    readonly handleDiscard: () => void;
  },
) {
  const saving = useProfileSave({
    profile,
    draftName: draft.draftName,
    picked: draft.photo.picked,
    onSaved: draft.handleDiscard,
  });
  useRevokeObjectUrl(draft.photo.picked?.url ?? null);
  return saving;
}

function useProfileSettings(onDirtyChange: (isDirty: boolean) => void) {
  const user = useUser();
  const removeAvatar = useRemoveAvatar();
  const draft = useProfileDraft(user.data ?? null, onDirtyChange);
  const saving = useProfileSaving(user.data ?? null, draft);

  const profile = user.data ?? null;
  const { picked, isPreparingPhoto } = draft.photo;
  const view = deriveProfileState(
    profile,
    draft.draftName,
    picked,
    saving.isSaving,
  );

  const handleSave = () => {
    if (view.canSave) saving.save();
  };
  const handleRemovePhoto = () =>
    draft.handleRemovePhoto(() => removeAvatar.mutate());

  return {
    user,
    profile,
    draft,
    ...view,
    isBusy: saving.isSaving || isPreparingPhoto || removeAvatar.isPending,
    handleRemovePhoto,
    saveBar: {
      saveFailed: saving.hasSaveError && !saving.isSaving,
      isSaving: saving.isSaving,
      isPreparingPhoto,
      canSave: view.canSave,
      onDiscard: draft.handleDiscard,
      onSave: handleSave,
    },
  };
}

function ProfileLoadError({ onRetry }: { readonly onRetry: () => void }) {
  const t = useTranslations("settings.profile");
  return (
    <Alert
      variant="destructive"
      className="flex max-w-md items-center justify-between gap-3"
    >
      <span>{t("loadError")}</span>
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

interface ProfileNameFieldProps {
  readonly value: string;
  readonly nameError: string | null;
  readonly onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

function ProfileNameField({
  value,
  nameError,
  onChange,
}: ProfileNameFieldProps) {
  const t = useTranslations("settings.profile");
  return (
    <div className="flex max-w-sm flex-col gap-2">
      <Label htmlFor="profile-full-name" className="text-xs">
        {t("fullName")}
      </Label>
      <Input
        id="profile-full-name"
        value={value}
        autoComplete="name"
        aria-invalid={nameError !== null}
        aria-describedby={
          nameError === null ? undefined : "profile-full-name-error"
        }
        onChange={onChange}
      />
      {nameError !== null && (
        <p id="profile-full-name-error" className="text-2xs text-destructive">
          {t("fullNameError", { max: ACCOUNT_LIMITS.fullNameMax })}
        </p>
      )}
    </div>
  );
}

interface ProfileEmailFieldProps {
  readonly email: string;
  readonly onManageAccounts: () => void;
}

function ProfileEmailField({
  email,
  onManageAccounts,
}: ProfileEmailFieldProps) {
  const t = useTranslations("settings.profile");
  return (
    <div className="flex max-w-sm flex-col gap-2">
      <Label htmlFor="profile-email" className="text-xs">
        {t("email")}
      </Label>
      <div className="relative">
        <Input
          id="profile-email"
          value={email}
          disabled
          readOnly
          aria-describedby="profile-email-help"
          className="pr-9"
        />
        <Lock
          aria-hidden="true"
          className="absolute top-1/2 right-3 size-3.5 -translate-y-1/2 text-faint"
        />
      </div>
      <p id="profile-email-help" className="text-2xs text-subtle">
        {t("emailLocked")}
      </p>
      <Button
        type="button"
        variant="link"
        size="sm"
        className="h-auto self-start p-0 text-2xs"
        onClick={onManageAccounts}
      >
        {t("manageAccounts")}
      </Button>
    </div>
  );
}

interface ProfileFormProps {
  readonly profile: UserProfile;
  readonly previewUrl: string | null;
  readonly hasAvatarError: boolean;
  readonly canRemovePhoto: boolean;
  readonly isBusy: boolean;
  readonly name: string;
  readonly nameError: string | null;
  readonly onPick: (file: File) => void;
  readonly onRemovePhoto: () => void;
  readonly onNameChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  readonly onManageAccounts: () => void;
}

function ProfileForm({
  profile,
  previewUrl,
  hasAvatarError,
  canRemovePhoto,
  isBusy,
  name,
  nameError,
  onPick,
  onRemovePhoto,
  onNameChange,
  onManageAccounts,
}: ProfileFormProps) {
  const t = useTranslations("settings.profile");
  return (
    <>
      <AvatarField
        previewUrl={previewUrl}
        canRemove={canRemovePhoto}
        error={hasAvatarError ? t("avatarFileError") : null}
        isBusy={isBusy}
        onPick={onPick}
        onRemove={onRemovePhoto}
      />
      <ProfileNameField
        value={name}
        nameError={nameError}
        onChange={onNameChange}
      />
      <ProfileEmailField
        email={profile.email}
        onManageAccounts={onManageAccounts}
      />
    </>
  );
}

interface ProfileSaveBarProps {
  readonly saveFailed: boolean;
  readonly isSaving: boolean;
  readonly isPreparingPhoto: boolean;
  readonly canSave: boolean;
  readonly onDiscard: () => void;
  readonly onSave: () => void;
}

interface SaveButtonProps {
  readonly isSaving: boolean;
  readonly canSave: boolean;
  readonly onSave: () => void;
}

function SaveButton({ isSaving, canSave, onSave }: SaveButtonProps) {
  const t = useTranslations("settings.profile");
  return (
    <Button
      type="button"
      size="sm"
      className="bg-brand text-xs text-on-brand hover:bg-brand/90"
      disabled={!canSave}
      onClick={onSave}
    >
      {isSaving && (
        <Loader2
          aria-hidden="true"
          className="animate-spin motion-reduce:animate-none"
        />
      )}
      {isSaving ? t("saving") : t("save")}
    </Button>
  );
}

function ProfileSaveBar({
  saveFailed,
  isSaving,
  isPreparingPhoto,
  canSave,
  onDiscard,
  onSave,
}: ProfileSaveBarProps) {
  const t = useTranslations("settings.profile");
  return (
    <div className="flex flex-col gap-2 border-t border-edge bg-panel px-6 py-3">
      {saveFailed && (
        <Alert variant="destructive" className="py-2 text-xs">
          {t("saveError")}
        </Alert>
      )}
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-xs"
          disabled={isSaving || isPreparingPhoto}
          onClick={onDiscard}
        >
          {t("discard")}
        </Button>
        <SaveButton isSaving={isSaving} canSave={canSave} onSave={onSave} />
      </div>
    </div>
  );
}

function ProfileHeader() {
  const t = useTranslations("settings.profile");
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-sm font-semibold">{t("title")}</h2>
      <p className="text-xs text-subtle">{t("description")}</p>
    </div>
  );
}

export function ProfileSettings({
  onDirtyChange,
  onManageAccounts,
}: ProfileSettingsProps) {
  const state = useProfileSettings(onDirtyChange);
  const { user, profile, draft } = state;

  const handleRetry = () => user.refetch();

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6">
        <ProfileHeader />
        {user.isPending && <ProfileSkeleton />}
        {user.isError && <ProfileLoadError onRetry={handleRetry} />}
        {profile !== null && (
          <ProfileForm
            profile={profile}
            previewUrl={draft.photo.picked?.url ?? null}
            hasAvatarError={draft.photo.hasAvatarError}
            canRemovePhoto={state.canRemovePhoto}
            isBusy={state.isBusy}
            name={draft.draftName ?? profile.fullName}
            nameError={state.nameError}
            onPick={draft.photo.handlePickPhoto}
            onRemovePhoto={state.handleRemovePhoto}
            onNameChange={draft.handleNameChange}
            onManageAccounts={onManageAccounts}
          />
        )}
      </div>
      {state.isDirty && <ProfileSaveBar {...state.saveBar} />}
    </>
  );
}
