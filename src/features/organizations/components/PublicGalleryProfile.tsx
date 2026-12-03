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

function GalleryAvatar({
  name,
  isCompact,
}: {
  readonly name: string;
  readonly isCompact: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-2xl bg-text font-semibold text-bg",
        isCompact ? "size-11 text-sm" : "size-14 text-lg sm:size-16",
      )}
    >
      {getInitials(name)}
    </span>
  );
}

function GalleryHeading({
  name,
  isCompact,
}: {
  readonly name: string;
  readonly isCompact: boolean;
}) {
  const HeadingTag = isCompact ? "p" : "h1";
  return (
    <HeadingTag
      className={cn(
        "font-semibold tracking-tight break-words text-text",
        isCompact ? "text-base" : "text-2xl sm:text-3xl",
      )}
    >
      {name}
    </HeadingTag>
  );
}

interface GalleryMetaProps {
  readonly projectCount: number | null;
  readonly websiteUrl: string;
}

function GalleryMeta({ projectCount, websiteUrl }: GalleryMetaProps) {
  const t = useTranslations("publicGallery");
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-subtle">
      {projectCount !== null && (
        <span className="tabular-nums">
          {t("designsCount", { count: projectCount })}
        </span>
      )}
      {websiteUrl !== "" && (
        <a
          href={websiteUrl}
          target="_blank"
          rel="noopener noreferrer nofollow ugc"
          aria-label={t("website", {
            label: websiteLabel(websiteUrl),
          })}
          className="inline-flex min-w-0 items-center gap-1 rounded-sm text-text underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-brand/60"
        >
          <Globe aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="truncate">{websiteLabel(websiteUrl)}</span>
        </a>
      )}
    </div>
  );
}

interface GalleryDescriptionProps {
  readonly text: string | null;
  readonly isEmpty: boolean;
  readonly isCompact: boolean;
}

function GalleryDescription({
  text,
  isEmpty,
  isCompact,
}: GalleryDescriptionProps) {
  if (text === null) return null;
  return (
    <p
      className={cn(
        "max-w-2xl break-words whitespace-pre-line",
        isCompact ? "text-xs" : "text-sm",
        isEmpty ? "text-faint italic" : "text-subtle",
      )}
    >
      {text}
    </p>
  );
}

export function PublicGalleryProfile({
  profile,
  projectCount,
  emptyDescription,
  isCompact,
  actions,
}: PublicGalleryProfileProps) {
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
        <GalleryAvatar name={profile.name} isCompact={isCompact} />
        <div className="flex min-w-0 flex-col gap-1.5">
          <GalleryHeading name={profile.name} isCompact={isCompact} />
          <GalleryDescription
            text={description}
            isEmpty={profile.description === ""}
            isCompact={isCompact}
          />
          <GalleryMeta
            projectCount={projectCount}
            websiteUrl={profile.websiteUrl}
          />
        </div>
      </div>
      {actions}
    </div>
  );
}
