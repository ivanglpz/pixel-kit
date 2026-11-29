import { ProjectPreview } from "@/components/dashboard/ProjectPreview";
import { usePastDateFormat } from "@/hooks/usePastDateFormat";
import type { PublicGalleryProject } from "@/utils/organizationVisibility";
import { buildPublicProjectHref } from "@/utils/organizationRoutes";
import { useTranslations } from "next-intl";
import Link from "next/link";

interface PublicGalleryCardProps {
  readonly project: PublicGalleryProject;
  readonly now: Date;
}

export function PublicGalleryCard({ project, now }: PublicGalleryCardProps) {
  const t = useTranslations("publicGallery");
  const { formatEditedAt } = usePastDateFormat();

  const name = project.name.trim() === "" ? t("untitled") : project.name;
  const edited =
    project.updatedAt === null ? null : formatEditedAt(project.updatedAt, now);

  return (
    <li className="min-w-0">
      <Link
        href={buildPublicProjectHref(project.id)}
        aria-label={t("openDesign", { name })}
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
