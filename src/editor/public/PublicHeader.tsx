import { PixelKitLogo } from "@/components/PixelKitLogo";
import { RemixButton } from "@/features/projects";
import { MakeWithAiButton } from "@/features/onboarding";
import { Button } from "@/components/ui/button";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import {
  buildProjectHref,
  buildProjectShareUrl,
  buildPublicGalleryHref,
} from "@/config/routes";
import type { PublicProjectIndex } from "@/domain/public-project";
import { Building2, ExternalLink, Link as LinkIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useIsOrganizationMember } from "@/features/organizations";
import { AuthorAvatar } from "./AuthorAvatar";
import { usePublicOrganization } from "./PublicOrganizationContext";
import { useTranslations } from "next-intl";

interface PublicHeaderProps {
  readonly projectId: string | null;
  readonly summary: PublicProjectIndex | null;
  readonly isLoading: boolean;
  readonly children?: ReactNode;
}

export function PublicHeader({
  projectId,
  summary,
  isLoading,
  children,
}: PublicHeaderProps) {
  const tCommon = useTranslations("common");
  const t = useTranslations("editor.public");
  const isMember = useIsOrganizationMember(
    summary === null ? null : summary.organizationId,
  );
  const { copy } = useCopyToClipboard();
  const tToasts = useTranslations("toasts");
  const organization = usePublicOrganization();

  const handleCopyLink = () => {
    if (projectId === null) return;
    copy(
      buildProjectShareUrl(window.location.origin, projectId, true),
      tToasts("linkCopied"),
    );
  };

  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b border-edge bg-panel px-3 text-text">
      <Link
        href="/"
        aria-label={tCommon("homeLink")}
        className="shrink-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
      >
        <PixelKitLogo className="[&>span:last-child]:hidden sm:[&>span:last-child]:inline" />
      </Link>
      <span aria-hidden="true" className="h-5 w-px shrink-0 bg-edge" />
      {isLoading && (
        <div aria-hidden="true" className="flex flex-col gap-1.5">
          <span className="block h-3.5 w-36 animate-pulse rounded bg-field motion-reduce:animate-none" />
          <span className="block h-2.5 w-20 animate-pulse rounded bg-field motion-reduce:animate-none" />
        </div>
      )}
      {summary !== null && (
        <div className="flex min-w-0 flex-col">
          <h1 title={summary.name} className="truncate text-sm font-semibold">
            {summary.name}
          </h1>
          <p className="flex min-w-0 items-center gap-1.5 text-2xs text-subtle">
            {summary.author !== null && (
              <>
                <AuthorAvatar
                  fullName={summary.author.fullName}
                  photoUrl={summary.author.photoUrl}
                />
                <span title={summary.author.fullName} className="truncate">
                  {t("by", { name: summary.author.fullName })}
                </span>
              </>
            )}
            {organization !== null && (
              <>
                {summary.author !== null && <span aria-hidden="true">·</span>}
                <Link
                  href={buildPublicGalleryHref(organization.slug)}
                  aria-label={t("organizationLink", {
                    name: organization.name,
                  })}
                  title={organization.name}
                  className="flex min-w-0 items-center gap-1 truncate rounded-sm font-medium text-text outline-none hover:underline focus-visible:ring-2 focus-visible:ring-brand/60"
                >
                  <Building2 aria-hidden="true" className="size-3 shrink-0" />
                  <span className="truncate">{organization.name}</span>
                </Link>
              </>
            )}
          </p>
        </div>
      )}
      {children}
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          aria-label={t("copyLink")}
          disabled={projectId === null}
          onClick={handleCopyLink}
        >
          <LinkIcon />
          <span className="hidden sm:inline">{t("copyLink")}</span>
        </Button>
        <MakeWithAiButton
          source="public_view"
          variant={isMember ? "outline" : "default"}
          compact
        />
        {!isMember && projectId !== null && summary !== null && (
          <RemixButton
            projectId={projectId}
            name={summary.name}
            source="public_view"
            variant="outline"
          />
        )}
        {isMember && projectId !== null && (
          <Button asChild size="sm" aria-label={t("openInEditor")}>
            <Link href={buildProjectHref(projectId)}>
              <ExternalLink />
              <span className="hidden sm:inline">{t("openInEditor")}</span>
            </Link>
          </Button>
        )}
      </div>
    </header>
  );
}
