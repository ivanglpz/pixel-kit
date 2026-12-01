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

export function ProfileSettings({
  onDirtyChange,
  onManageAccounts,
}: ProfileSettingsProps) {
  const t = useTranslations("settings.profile");
  const [draftName, setDraftName] = useState<string | null>(null);
  const [picked, setPicked] = useState<PickedPhoto | null>(null);
  const [hasAvatarError, setHasAvatarError] = useState(false);
  const [isPreparingPhoto, setIsPreparingPhoto] = useState(false);

  const user = useUser();
  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadAvatar();
  const removeAvatar = useRemoveAvatar();

  const profile = user.data ?? null;
  const nameError = draftName === null ? null : validateFullName(draftName);
  const isDirty =
    profile !== null && isProfileDirty(profile, draftName, picked);
  const isSaving = updateProfile.isPending || uploadAvatar.isPending;
  const canSave = isDirty && nameError === null && !isSaving;
  const canRemovePhoto =
    picked !== null || (profile !== null && profile.photoUrl !== null);

  const handleNameChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (profile === null) return;
    setDraftName(event.target.value);
    onDirtyChange(isProfileDirty(profile, event.target.value, picked));
  };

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

  const handleRemovePhoto = () => {
    setHasAvatarError(false);
    if (picked === null) {
      removeAvatar.mutate();
      return;
    }
    setPicked(null);
    if (profile !== null)
      onDirtyChange(isProfileDirty(profile, draftName, null));
  };

  const handleDiscard = () => {
    setDraftName(null);
    setPicked(null);
    setHasAvatarError(false);
    onDirtyChange(false);
  };

  const handleSave = () => {
    if (!canSave || profile === null) return;
    const nextName = (draftName ?? profile.fullName).trim();

    const finishSave = () => {
      toast.success(t("updated"));
      handleDiscard();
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

  useRevokeObjectUrl(picked?.url ?? null);

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-sm font-semibold">{t("title")}</h2>
          <p className="text-xs text-subtle">{t("description")}</p>
        </div>
        {user.isPending && <ProfileSkeleton />}
        {user.isError && (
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
              onClick={() => user.refetch()}
            >
              {t("tryAgain")}
            </Button>
          </Alert>
        )}
        {profile !== null && (
          <>
            <AvatarField
              previewUrl={picked?.url ?? null}
              canRemove={canRemovePhoto}
              error={hasAvatarError ? t("avatarFileError") : null}
              isBusy={isSaving || isPreparingPhoto || removeAvatar.isPending}
              onPick={handlePickPhoto}
              onRemove={handleRemovePhoto}
            />
            <div className="flex max-w-sm flex-col gap-2">
              <Label htmlFor="profile-full-name" className="text-xs">
                {t("fullName")}
              </Label>
              <Input
                id="profile-full-name"
                value={draftName ?? profile.fullName}
                autoComplete="name"
                aria-invalid={nameError !== null}
                aria-describedby={
                  nameError === null ? undefined : "profile-full-name-error"
                }
                onChange={handleNameChange}
              />
              {nameError !== null && (
                <p
                  id="profile-full-name-error"
                  className="text-2xs text-destructive"
                >
                  {t("fullNameError", { max: ACCOUNT_LIMITS.fullNameMax })}
                </p>
              )}
            </div>
            <div className="flex max-w-sm flex-col gap-2">
              <Label htmlFor="profile-email" className="text-xs">
                {t("email")}
              </Label>
              <div className="relative">
                <Input
                  id="profile-email"
                  value={profile.email}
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
          </>
        )}
      </div>
      {isDirty && (
        <div className="flex flex-col gap-2 border-t border-edge bg-panel px-6 py-3">
          {updateProfile.isError && !isSaving && (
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
              onClick={handleDiscard}
            >
              {t("discard")}
            </Button>
            <Button
              type="button"
              size="sm"
              className="bg-brand text-xs text-on-brand hover:bg-brand/90"
              disabled={!canSave}
              onClick={handleSave}
            >
              {isSaving && (
                <Loader2
                  aria-hidden="true"
                  className="animate-spin motion-reduce:animate-none"
                />
              )}
              {isSaving ? t("saving") : t("save")}
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
