import { getInitials } from "@/utils/initials";
import { useState } from "react";

interface AuthorAvatarProps {
  readonly fullName: string;
  readonly photoUrl: string | null;
}

export function AuthorAvatar({ fullName, photoUrl }: AuthorAvatarProps) {
  const [hasFailed, setHasFailed] = useState(false);

  if (photoUrl !== null && photoUrl !== "" && !hasFailed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- avatar URLs come from Cloudinary and other hosts that next.config does not allow-list
      <img
        src={photoUrl}
        alt=""
        onError={() => setHasFailed(true)}
        className="size-4 shrink-0 rounded-full object-cover"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="flex size-4 shrink-0 items-center justify-center rounded-full bg-selected text-[9px] font-medium text-text"
    >
      {getInitials(fullName)}
    </span>
  );
}
