import { LOGIN_PATH } from "@/config/trust";
import { PixelKitLogo } from "@/components/PixelKitLogo";
import { Button } from "@/components/ui/button";
import type { PublicOrganizationGallery } from "@/domain/organization-visibility";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { usePublicGalleryProjects } from "@/features/public-gallery/hooks/usePublicGalleryProjects";
import { buildGuestHref, buildPublicGalleryHref } from "@/config/routes";
import { LayoutDashboard, Link as LinkIcon, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { PublicGalleryCard } from "./PublicGalleryCard";
import { PublicGalleryProfile } from "@/features/organizations";
import { MakeWithAiButton } from "@/features/onboarding";

interface PublicGalleryViewProps {
  readonly gallery: PublicOrganizationGallery;
  readonly now: Date;
}

function PublicGalleryHeader() {
  const t = useTranslations("publicGallery");
  const tCommon = useTranslations("common");

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link
          href="/"
          aria-label={t("homeLink")}
          className="rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <PixelKitLogo />
        </Link>
        <div className="ml-auto flex items-center gap-1.5">
          <Button asChild variant="ghost" size="sm">
            <Link href={LOGIN_PATH}>{tCommon("login")}</Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="max-sm:hidden">
            <Link href={LOGIN_PATH}>{tCommon("signup")}</Link>
          </Button>
          <Button asChild size="sm">
            <Link href={buildGuestHref()}>{tCommon("tryWithoutAccount")}</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

function PublicGalleryEmpty({ name }: { readonly name: string }) {
  const t = useTranslations("publicGallery");
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-edge px-6 py-20 text-center">
      <LayoutDashboard aria-hidden="true" className="size-8 text-faint" />
      <h2 className="text-sm font-semibold text-text">{t("emptyTitle")}</h2>
      <p className="max-w-sm text-xs text-subtle">
        {t("emptyDescription", { name })}
      </p>
    </div>
  );
}

function PublicGalleryShareButton({ slug }: { readonly slug: string }) {
  const t = useTranslations("publicGallery");
  const { copy } = useCopyToClipboard();

  const handleCopy = () => {
    copy(
      `${window.location.origin}${buildPublicGalleryHref(slug)}`,
      t("linkCopied"),
    );
  };

  return (
    <Button variant="outline" size="sm" onClick={handleCopy}>
      <LinkIcon />
      {t("shareGallery")}
    </Button>
  );
}

function PublicGalleryLoadMore({
  isLoading,
  hasError,
  onLoadMore,
}: {
  readonly isLoading: boolean;
  readonly hasError: boolean;
  readonly onLoadMore: () => void;
}) {
  const t = useTranslations("publicGallery");

  const idleLabel = hasError ? t("retry") : t("loadMore");

  return (
    <div className="flex flex-col items-center gap-2">
      {hasError && (
        <p role="alert" className="text-xs text-subtle">
          {t("loadMoreError")}
        </p>
      )}
      <Button
        variant="outline"
        size="sm"
        disabled={isLoading}
        onClick={onLoadMore}
      >
        {isLoading && (
          <Loader2 className="animate-spin motion-reduce:animate-none" />
        )}
        {isLoading ? t("loadingMore") : idleLabel}
      </Button>
    </div>
  );
}

function PublicGalleryHero({
  gallery,
}: {
  readonly gallery: PublicGalleryViewProps["gallery"];
}) {
  const t = useTranslations("publicGallery");
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs font-medium text-subtle">{t("eyebrow")}</p>
      <PublicGalleryProfile
        profile={gallery}
        projectCount={gallery.projectCount}
        emptyDescription={null}
        isCompact={false}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <PublicGalleryShareButton slug={gallery.slug} />
            <MakeWithAiButton
              source="gallery"
              variant="default"
              compact={false}
            />
          </div>
        }
      />
    </div>
  );
}

function PublicGalleryFooter() {
  const t = useTranslations("publicGallery");
  return (
    <footer className="border-t border-border/70">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 sm:px-6">
        <p className="text-xs text-subtle">{t("madeWith")}</p>
        <Button asChild variant="outline" size="sm">
          <Link href={buildGuestHref()}>{t("tryIt")}</Link>
        </Button>
      </div>
    </footer>
  );
}

export function PublicGalleryView({ gallery, now }: PublicGalleryViewProps) {
  const { projects, hasMore, isLoadingMore, hasLoadMoreError, loadMore } =
    usePublicGalleryProjects(gallery.slug, gallery);

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-text">
      <PublicGalleryHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
        <PublicGalleryHero gallery={gallery} />
        {projects.length === 0 ? (
          <PublicGalleryEmpty name={gallery.name} />
        ) : (
          <ul className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {projects.map((project) => (
              <PublicGalleryCard key={project.id} project={project} now={now} />
            ))}
          </ul>
        )}
        {hasMore && (
          <PublicGalleryLoadMore
            isLoading={isLoadingMore}
            hasError={hasLoadMoreError}
            onLoadMore={loadMore}
          />
        )}
      </main>
      <PublicGalleryFooter />
    </div>
  );
}
