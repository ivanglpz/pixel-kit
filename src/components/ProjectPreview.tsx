import { cn } from "@/lib/utils";
import { hasProjectPreview } from "@/domain/project-list";
import { LayoutDashboard } from "lucide-react";
import { useState } from "react";
import { RemoteImage } from "@/components/RemoteImage";

interface ProjectPreviewProps {
  readonly previewUrl: string;
  readonly imageClassName: string;
  readonly iconClassName: string;
}

export function ProjectPreview({
  previewUrl,
  imageClassName,
  iconClassName,
}: ProjectPreviewProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (hasProjectPreview(previewUrl) && previewUrl !== failedUrl) {
    return (
      <RemoteImage
        src={previewUrl}
        alt=""
        loading="lazy"
        onError={() => setFailedUrl(previewUrl)}
        className={imageClassName}
      />
    );
  }

  return (
    <LayoutDashboard
      aria-hidden="true"
      className={cn("text-faint", iconClassName)}
    />
  );
}
