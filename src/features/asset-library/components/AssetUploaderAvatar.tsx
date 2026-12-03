import { cn } from "@/lib/utils";
import { RemoteImage } from "@/components/RemoteImage";

interface AssetUploaderAvatarProps {
  readonly fullName: string;
  readonly photoUrl: string | null;
  readonly className: string;
}

export function AssetUploaderAvatar({
  fullName,
  photoUrl,
  className,
}: AssetUploaderAvatarProps) {
  if (photoUrl !== null) {
    return (
      <RemoteImage
        src={photoUrl}
        alt=""
        aria-hidden="true"
        className={cn("shrink-0 rounded-full object-cover", className)}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-field text-[9px] font-medium text-subtle uppercase",
        className,
      )}
    >
      {fullName.slice(0, 1)}
    </span>
  );
}
