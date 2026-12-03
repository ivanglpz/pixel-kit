import { Seo } from "@/components/seo";
import {
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  organizationCardPath,
  organizationGalleryJsonLd,
  organizationGalleryPath,
  SITE_URL,
} from "@/config/seo";
import type { PublicOrganizationGallery } from "@/domain/organization-visibility";
import { toLocale } from "@/i18n/config";
import { useTranslations } from "next-intl";
import { useRouter } from "next/router";
import { PublicGalleryView } from "./PublicGalleryView";

export type PublicGalleryPageProps = {
  readonly gallery: PublicOrganizationGallery | null;
  readonly path: string;
  readonly now: string;
};

function MissingGallerySeo({ path }: { readonly path: string }) {
  const t = useTranslations("seo");
  return (
    <Seo
      title={t("galleryMissing.title")}
      description={t("galleryMissing.description")}
      path={path}
      image={null}
      type="website"
      noindex
      keywords={null}
      modifiedTime={null}
      structuredData={null}
    />
  );
}

function useGalleryDescription(gallery: PublicOrganizationGallery) {
  const t = useTranslations("seo");
  return gallery.description === ""
    ? t("gallery.description", {
        name: gallery.name,
        count: gallery.projectCount,
      })
    : gallery.description;
}

function FoundGallerySeo({
  gallery,
}: {
  readonly gallery: PublicOrganizationGallery;
}) {
  const t = useTranslations("seo");
  const router = useRouter();
  const description = useGalleryDescription(gallery);

  const locale = toLocale(router.locale);
  const title = t("gallery.title", { name: gallery.name });

  return (
    <Seo
      title={title}
      description={description}
      path={organizationGalleryPath(gallery.slug)}
      type="website"
      noindex={false}
      keywords={null}
      modifiedTime={gallery.projects[0]?.updatedAt ?? null}
      image={{
        url: organizationCardPath(gallery, locale),
        alt: t("gallery.imageAlt", { name: gallery.name }),
        width: OG_IMAGE_WIDTH,
        height: OG_IMAGE_HEIGHT,
      }}
      structuredData={organizationGalleryJsonLd({
        gallery,
        name: title,
        description,
        locale,
        siteUrl: SITE_URL,
      })}
    />
  );
}

function PublicGallerySeo({
  gallery,
  path,
}: Pick<PublicGalleryPageProps, "gallery" | "path">) {
  if (gallery === null) return <MissingGallerySeo path={path} />;
  return <FoundGallerySeo gallery={gallery} />;
}

function PublicGalleryMissing() {
  const t = useTranslations("seo.galleryMissing");
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-2 bg-bg p-6 text-center text-text">
      <h1 className="text-lg font-semibold">{t("title")}</h1>
      <p className="max-w-sm text-sm text-subtle">{t("description")}</p>
    </main>
  );
}

export const PublicGalleryPage = ({
  gallery,
  path,
  now,
}: PublicGalleryPageProps) => {
  return (
    <>
      <PublicGallerySeo gallery={gallery} path={path} />
      {gallery === null ? (
        <PublicGalleryMissing />
      ) : (
        <PublicGalleryView gallery={gallery} now={new Date(now)} />
      )}
    </>
  );
};
