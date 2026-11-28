import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  useRemoveAvatar,
  useUpdateProfile,
  useUploadAvatar,
} from "@/hooks/useAccount";
import { useUser, type UserProfile } from "@/hooks/useUser";
import { validateAvatarFile, validateFullName } from "@/utils/account";
import { Loader2, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AvatarField } from "./AvatarField";

interface PickedPhoto {
  readonly file: File;
  readonly url: string;
}

interface ProfileSettingsProps {
  readonly onDirtyChange: (isDirty: boolean) => void;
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
  return (
    <div
      role="status"
      className="flex flex-col gap-6 animate-pulse motion-reduce:animate-none"
    >
      <span className="sr-only">Loading your account</span>
      <div className="size-18 rounded-full bg-field" />
      <div className="h-9 max-w-sm rounded-md bg-field" />
      <div className="h-9 max-w-sm rounded-md bg-field" />
    </div>
  );
}

export function ProfileSettings({ onDirtyChange }: ProfileSettingsProps) {
  const [draftName, setDraftName] = useState<string | null>(null);
  const [picked, setPicked] = useState<PickedPhoto | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  const user = useUser();
  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadAvatar();
  const removeAvatar = useRemoveAvatar();

  const profile = user.data ?? null;
  const fullName = draftName ?? profile?.fullName ?? "";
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

  const handlePickPhoto = (file: File) => {
    const fileError = validateAvatarFile(file);
    setAvatarError(fileError);
    if (fileError !== null || profile === null) return;
    const nextPicked = { file, url: URL.createObjectURL(file) };
    setPicked(nextPicked);
    onDirtyChange(isProfileDirty(profile, draftName, nextPicked));
  };

  const handleRemovePhoto = () => {
    setAvatarError(null);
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
    setAvatarError(null);
    onDirtyChange(false);
  };

  const handleSave = () => {
    if (!canSave) return;

    const finishSave = () => {
      toast.success("Profile updated");
      handleDiscard();
    };
    const savePhoto = () => {
      if (picked === null) {
        finishSave();
        return;
      }
      uploadAvatar.mutate(picked.file, { onSuccess: finishSave });
    };

    if (profile !== null && fullName.trim() === profile.fullName) {
      savePhoto();
      return;
    }
    updateProfile.mutate(
      { fullName: fullName.trim() },
      { onSuccess: savePhoto },
    );
  };

  useEffect(
    () => () => {
      if (picked !== null) URL.revokeObjectURL(picked.url);
    },
    [picked],
  );

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-sm font-semibold">Profile</h2>
          <p className="text-xs text-subtle">
            Your photo and name across Pixel Kit.
          </p>
        </div>
        {user.isPending && <ProfileSkeleton />}
        {user.isError && (
          <Alert
            variant="destructive"
            className="flex max-w-md items-center justify-between gap-3"
          >
            <span>We couldn&apos;t load your account.</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-xs text-text"
              onClick={() => user.refetch()}
            >
              Try again
            </Button>
          </Alert>
        )}
        {profile !== null && (
          <>
            <AvatarField
              previewUrl={picked?.url ?? null}
              canRemove={canRemovePhoto}
              error={avatarError}
              isBusy={isSaving || removeAvatar.isPending}
              onPick={handlePickPhoto}
              onRemove={handleRemovePhoto}
            />
            <div className="flex max-w-sm flex-col gap-2">
              <Label htmlFor="profile-full-name" className="text-xs">
                Full name
              </Label>
              <Input
                id="profile-full-name"
                value={fullName}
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
                  {nameError}
                </p>
              )}
            </div>
            <div className="flex max-w-sm flex-col gap-2">
              <Label htmlFor="profile-email" className="text-xs">
                Email
              </Label>
              <div className="relative">
                <Input
                  id="profile-email"
                  value={profile.email}
                  disabled
                  readOnly
                  className="pr-9"
                />
                <Lock
                  aria-hidden="true"
                  className="absolute top-1/2 right-3 size-3.5 -translate-y-1/2 text-faint"
                />
              </div>
              <p className="text-2xs text-subtle">
                Contact support to change your email.
              </p>
            </div>
          </>
        )}
      </div>
      {isDirty && (
        <div className="flex flex-col gap-2 border-t border-edge bg-panel px-6 py-3">
          {updateProfile.isError && !isSaving && (
            <Alert variant="destructive" className="py-2 text-xs">
              We couldn&apos;t save your profile. Try again.
            </Alert>
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-xs"
              disabled={isSaving}
              onClick={handleDiscard}
            >
              Discard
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
              {isSaving ? "Saving..." : "Save changes"}
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
