import type { PublicOrganizationProfile } from "@/domain/organization-visibility";
import { websiteLabel } from "@/domain/organization-visibility";
import { getInitials } from "@/utils/initials";
import { cn } from "@/lib/utils";
import { Globe } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

interface PublicGalleryProfileProps {
  readonly profile: Pick<
    PublicOrganizationProfile,
    "name" | "description" | "websiteUrl"
  >;
  readonly projectCount: number | null;
  readonly emptyDescription: string | null;
  readonly isCompact: boolean;
  readonly actions: ReactNode | null;
}

export function PublicGalleryProfile({
  profile,
  projectCount,
  emptyDescription,
  isCompact,
  actions,
}: PublicGalleryProfileProps) {
  const t = useTranslations("publicGallery");
  const HeadingTag = isCompact ? "p" : "h1";
  const description =
    profile.description === "" ? emptyDescription : profile.description;

  return (
    <div
      className={cn(
        "flex flex-col gap-4",
        !isCompact && "sm:flex-row sm:items-end sm:justify-between",
      )}
    >
      <div className="flex min-w-0 items-start gap-4">
        <span
          aria-hidden="true"
          className={cn(
            "flex shrink-0 items-center justify-center rounded-2xl bg-text font-semibold text-bg",
            isCompact ? "size-11 text-sm" : "size-14 text-lg sm:size-16",
          )}
        >
          {getInitials(profile.name)}
        </span>
        <div className="flex min-w-0 flex-col gap-1.5">
          <HeadingTag
            className={cn(
              "font-semibold tracking-tight break-words text-text",
              isCompact ? "text-base" : "text-2xl sm:text-3xl",
            )}
          >
            {profile.name}
          </HeadingTag>
          {description !== null && (
            <p
              className={cn(
                "max-w-2xl break-words whitespace-pre-line",
                isCompact ? "text-xs" : "text-sm",
                profile.description === ""
                  ? "text-faint italic"
                  : "text-subtle",
              )}
            >
              {description}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-subtle">
            {projectCount !== null && (
              <span className="tabular-nums">
                {t("designsCount", { count: projectCount })}
              </span>
            )}
            {profile.websiteUrl !== "" && (
              <a
                href={profile.websiteUrl}
                target="_blank"
                rel="noopener noreferrer nofollow ugc"
                aria-label={t("website", {
                  label: websiteLabel(profile.websiteUrl),
                })}
                className="inline-flex min-w-0 items-center gap-1 rounded-sm text-text underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-brand/60"
              >
                <Globe aria-hidden="true" className="size-3.5 shrink-0" />
                <span className="truncate">
                  {websiteLabel(profile.websiteUrl)}
                </span>
              </a>
            )}
          </div>
        </div>
      </div>
      {actions}
    </div>
  );
}
