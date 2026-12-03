import { cn } from "@/lib/utils";
import { useUser } from "../hooks/useUser";
import { getInitials } from "@/utils/initials";
import { useState } from "react";

const AVATAR_SIZE_CLASS = {
  sm: "size-7 text-xs",
  md: "size-8 text-xs",
  xl: "size-18 text-xl",
} as const;

interface ProfileAvatarProps {
  readonly size: keyof typeof AVATAR_SIZE_CLASS;
  readonly previewUrl: string | null;
}

function isUsablePhoto(
  photoUrl: string | null,
  failedPhotoUrl: string | null,
): photoUrl is string {
  return photoUrl !== null && photoUrl !== "" && photoUrl !== failedPhotoUrl;
}

export function ProfileAvatar({ size, previewUrl }: ProfileAvatarProps) {
  const user = useUser();

  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null);

  const profile = user.data ?? null;
  const photoUrl = previewUrl ?? profile?.photoUrl ?? null;
  const sizeClass = AVATAR_SIZE_CLASS[size];

  if (user.isPending) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "block shrink-0 animate-pulse rounded-full bg-field motion-reduce:animate-none",
          sizeClass,
        )}
      />
    );
  }

  if (isUsablePhoto(photoUrl, failedPhotoUrl)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- remote avatar of any origin
      <img
        src={photoUrl}
        alt=""
        onError={() => setFailedPhotoUrl(photoUrl)}
        className={cn("shrink-0 rounded-full object-cover", sizeClass)}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-selected font-medium text-text",
        sizeClass,
      )}
    >
      {getInitials(profile?.fullName ?? null)}
    </span>
  );
}
