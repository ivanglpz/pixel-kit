import { PublicGalleryView } from "@/components/public-gallery/PublicGalleryView";
import { Seo } from "@/components/seo";
import { findPublicOrganizationGallery } from "@/db/publicOrganizations";
import { toLocale } from "@/i18n/config";
import { PUBLIC_PAGE_CACHE_CONTROL } from "@/utils/cache-control";
import { readOrganizationSlugParam } from "@/utils/organizationSlug";
import type { PublicOrganizationGallery } from "@/utils/organizationVisibility";
import { reportError } from "@/utils/report-error";
import {
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  organizationCardPath,
  organizationGalleryJsonLd,
  organizationGalleryPath,
  SITE_URL,
} from "@/utils/seo";
import type { GetServerSideProps } from "next";
import { useTranslations } from "next-intl";
import { useRouter } from "next/router";

type PublicGalleryPageProps = {
  readonly gallery: PublicOrganizationGallery | null;
  readonly path: string;
  readonly now: string;
};

const MISSING_GALLERY_CACHE_CONTROL = "public, s-maxage=60";

async function readGallery(slug: string): Promise<{
  readonly gallery: PublicOrganizationGallery | null;
  readonly failed: boolean;
}> {
  try {
    return {
      gallery: await findPublicOrganizationGallery(slug),
      failed: false,
    };
  } catch (error) {
    reportError("Public gallery lookup failed:", error);
    return { gallery: null, failed: true };
  }
}

export const getServerSideProps: GetServerSideProps<
  PublicGalleryPageProps
> = async ({ params, res }) => {
  const slug = readOrganizationSlugParam(params?.slug);
  if (slug === null) return { notFound: true };
  const { gallery, failed } = await readGallery(slug);
  if (gallery === null) res.statusCode = failed ? 503 : 404;
  if (!failed) {
    res.setHeader(
      "Cache-Control",
      gallery === null
        ? MISSING_GALLERY_CACHE_CONTROL
        : PUBLIC_PAGE_CACHE_CONTROL,
    );
  }
  return {
    props: {
      gallery,
      path: organizationGalleryPath(slug),
      now: new Date().toISOString(),
    },
  };
};

function PublicGallerySeo({
  gallery,
  path,
}: Pick<PublicGalleryPageProps, "gallery" | "path">) {
  const t = useTranslations("seo");
  const router = useRouter();
  const locale = toLocale(router.locale);

  if (gallery === null) {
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

  const title = t("gallery.title", { name: gallery.name });
  const description =
    gallery.description === ""
      ? t("gallery.description", {
          name: gallery.name,
          count: gallery.projectCount,
        })
      : gallery.description;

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

function PublicGalleryMissing() {
  const t = useTranslations("seo.galleryMissing");
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-2 bg-bg p-6 text-center text-text">
      <h1 className="text-lg font-semibold">{t("title")}</h1>
      <p className="max-w-sm text-sm text-subtle">{t("description")}</p>
    </main>
  );
}

const PublicGalleryPage = ({ gallery, path, now }: PublicGalleryPageProps) => {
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

export default PublicGalleryPage;
