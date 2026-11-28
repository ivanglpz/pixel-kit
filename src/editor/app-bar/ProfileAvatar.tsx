import { useUser } from "@/hooks/useUser";
import { useState } from "react";

const NO_NAME_INITIAL = "?";

function getInitials(fullName: string | null): string {
  if (fullName === null) return NO_NAME_INITIAL;
  const initials = fullName
    .split(/\s+/)
    .filter((word) => word !== "")
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
  return initials === "" ? NO_NAME_INITIAL : initials;
}

export function ProfileAvatar() {
  const user = useUser();

  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null);

  const profile = user.data?.user ?? null;
  const photoUrl = profile?.photoUrl ?? null;

  if (user.isPending) {
    return (
      <span
        aria-hidden="true"
        className="block size-7 shrink-0 animate-pulse rounded-full bg-field motion-reduce:animate-none"
      />
    );
  }

  if (photoUrl !== null && photoUrl !== "" && photoUrl !== failedPhotoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- remote avatar of any origin
      <img
        src={photoUrl}
        alt=""
        onError={() => setFailedPhotoUrl(photoUrl)}
        className="size-7 shrink-0 rounded-full object-cover"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="flex size-7 shrink-0 items-center justify-center rounded-full bg-selected text-xs font-medium text-text"
    >
      {getInitials(profile?.fullName ?? null)}
    </span>
  );
}
