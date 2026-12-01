import { ProjectPreview } from "@/components/ProjectPreview";
import { usePastDateFormat } from "@/hooks/usePastDateFormat";
import { useSessionState } from "@/hooks/useSessionState";
import { track } from "@/analytics/client";
import type { PublicGalleryProject } from "@/domain/organization-visibility";
import { buildPublicProjectHref, galleryRemixHref } from "@/config/routes";
import { currentDeviceType } from "@/utils/device-type";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/router";
import type { MouseEvent } from "react";
import { isPlainClick, opensEditableCopy } from "../utils/gallery-open";

interface PublicGalleryCardProps {
  readonly project: PublicGalleryProject;
  readonly now: Date;
}

export function PublicGalleryCard({ project, now }: PublicGalleryCardProps) {
  const t = useTranslations("publicGallery");
  const { formatEditedAt } = usePastDateFormat();
  const router = useRouter();
  const session = useSessionState();

  const name = project.name.trim() === "" ? t("untitled") : project.name;
  const edited =
    project.updatedAt === null ? null : formatEditedAt(project.updatedAt, now);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const deviceType = currentDeviceType();
    const editable = opensEditableCopy({
      deviceType,
      session,
      isPlainClick: isPlainClick(event),
    });
    track("gallery_project_opened", { device_type: deviceType, editable });
    if (!editable) return;
    event.preventDefault();
    void router.push(galleryRemixHref(project.id));
  };

  const handleAuxClick = () => {
    track("gallery_project_opened", {
      device_type: currentDeviceType(),
      editable: false,
    });
  };

  return (
    <li className="min-w-0">
      <Link
        href={buildPublicProjectHref(project.id)}
        aria-label={t("openDesign", { name })}
        onClick={handleClick}
        onAuxClick={handleAuxClick}
        className="group flex flex-col overflow-hidden rounded-xl border border-edge bg-panel outline-none transition-[border-color,box-shadow] duration-150 hover:border-line-muted hover:shadow-sm focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none"
      >
        <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden bg-field">
          <ProjectPreview
            previewUrl={project.previewUrl}
            imageClassName="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            iconClassName="size-8"
          />
        </div>
        <div className="flex flex-col gap-0.5 p-3">
          <p title={name} className="truncate text-xs font-semibold text-text">
            {name}
          </p>
          {edited !== null && (
            <p className="truncate text-2xs text-subtle tabular-nums">
              {edited.label}
            </p>
          )}
        </div>
      </Link>
    </li>
  );
}
