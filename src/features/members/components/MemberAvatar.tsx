import { getMemberInitial } from "@/domain/members";
import { useState } from "react";

interface MemberAvatarProps {
  readonly fullName: string;
  readonly photoUrl: string | null;
}

export function MemberAvatar({ fullName, photoUrl }: MemberAvatarProps) {
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null);

  if (photoUrl !== null && photoUrl !== failedPhotoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- remote avatar of any origin
      <img
        src={photoUrl}
        alt=""
        onError={() => setFailedPhotoUrl(photoUrl)}
        className="size-8 shrink-0 rounded-full object-cover"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-field text-xs font-medium text-subtle"
    >
      {getMemberInitial(fullName)}
    </span>
  );
}
