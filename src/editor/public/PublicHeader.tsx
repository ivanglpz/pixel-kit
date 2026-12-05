import { PixelKitLogo } from "@/components/PixelKitLogo";
import { MakeWithAiButton, MakeWithAiMenuItem } from "@/features/onboarding";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { buildProjectHref, buildPublicGalleryHref } from "@/config/routes";
import type { PublicProjectIndex } from "@/domain/public-project";
import {
  Building2,
  ExternalLink,
  Link as LinkIcon,
  MoreHorizontal,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import type { ReactNode } from "react";
import type { PublicOrganizationLink } from "@/config/seo";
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

type PublicAuthor = NonNullable<PublicProjectIndex["author"]>;

function HeaderBrand() {
  const tCommon = useTranslations("common");

  return (
    <>
      <Link
        href="/"
        aria-label={tCommon("homeLink")}
        className="shrink-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
      >
        <PixelKitLogo className="[&>span:last-child]:hidden sm:[&>span:last-child]:inline" />
      </Link>
      <span aria-hidden="true" className="h-5 w-px shrink-0 bg-edge" />
    </>
  );
}

function SummarySkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-1.5">
      <span className="block h-3.5 w-36 animate-pulse rounded bg-field motion-reduce:animate-none" />
      <span className="block h-2.5 w-20 animate-pulse rounded bg-field motion-reduce:animate-none" />
    </div>
  );
}

function AuthorByline({ author }: { readonly author: PublicAuthor }) {
  const t = useTranslations("editor.public");

  return (
    <>
      <AuthorAvatar fullName={author.fullName} photoUrl={author.photoUrl} />
      <span title={author.fullName} className="truncate">
        {t("by", { name: author.fullName })}
      </span>
    </>
  );
}

function OrganizationBadge({
  organization,
  hasAuthor,
}: {
  readonly organization: PublicOrganizationLink;
  readonly hasAuthor: boolean;
}) {
  const t = useTranslations("editor.public");

  return (
    <>
      {hasAuthor && <span aria-hidden="true">·</span>}
      <Link
        href={buildPublicGalleryHref(organization.slug)}
        aria-label={t("organizationLink", { name: organization.name })}
        title={organization.name}
        className="flex min-w-0 items-center gap-1 truncate rounded-sm font-medium text-text outline-none hover:underline focus-visible:ring-2 focus-visible:ring-brand/60"
      >
        <Building2 aria-hidden="true" className="size-3 shrink-0" />
        <span className="truncate">{organization.name}</span>
      </Link>
    </>
  );
}

function ProjectSummary({ summary }: { readonly summary: PublicProjectIndex }) {
  const organization = usePublicOrganization();

  return (
    <div className="flex min-w-0 flex-col">
      <h1 title={summary.name} className="truncate text-sm font-semibold">
        {summary.name}
      </h1>
      <p className="flex min-w-0 items-center gap-1.5 text-2xs text-subtle">
        {summary.author !== null && <AuthorByline author={summary.author} />}
        {organization !== null && (
          <OrganizationBadge
            organization={organization}
            hasAuthor={summary.author !== null}
          />
        )}
      </p>
    </div>
  );
}

interface HeaderActionsProps {
  readonly projectId: string | null;
  readonly isMember: boolean;
}

function useCopyProjectLink(projectId: string | null) {
  const tToasts = useTranslations("toasts");
  const { copy } = useCopyToClipboard();
  const router = useRouter();

  return () => {
    if (projectId === null) return;
    const [path = ""] = router.asPath.split(/[?#]/);
    copy(`${window.location.origin}${path}`, tToasts("linkCopied"));
  };
}

function PrimaryAction({ projectId, isMember }: HeaderActionsProps) {
  const t = useTranslations("editor.public");

  if (isMember && projectId !== null) {
    return (
      <Button asChild size="sm">
        <Link href={buildProjectHref(projectId)}>
          <ExternalLink />
          <span className="hidden sm:inline">{t("openInEditor")}</span>
          <span className="sr-only sm:hidden">{t("openInEditor")}</span>
        </Link>
      </Button>
    );
  }

  return <MakeWithAiButton source="public_view" variant="default" compact />;
}

function ActionsMenu({ projectId, isMember }: HeaderActionsProps) {
  const t = useTranslations("editor.public");
  const handleCopyLink = useCopyProjectLink(projectId);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon-md" aria-label={t("actions")}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          disabled={projectId === null}
          onSelect={handleCopyLink}
        >
          <LinkIcon />
          {t("copyLink")}
        </DropdownMenuItem>
        {isMember && <MakeWithAiMenuItem source="public_view" />}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function HeaderActions(props: HeaderActionsProps) {
  return (
    <div className="ml-auto flex shrink-0 items-center gap-2">
      <PrimaryAction {...props} />
      <ActionsMenu {...props} />
    </div>
  );
}

export function PublicHeader({
  projectId,
  summary,
  isLoading,
  children,
}: PublicHeaderProps) {
  const isMember = useIsOrganizationMember(
    summary === null ? null : summary.organizationId,
  );

  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b border-edge bg-panel px-3 text-text">
      <HeaderBrand />
      {isLoading && <SummarySkeleton />}
      {summary !== null && <ProjectSummary summary={summary} />}
      {children}
      <HeaderActions projectId={projectId} isMember={isMember} />
    </header>
  );
}
