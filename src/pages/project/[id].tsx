import { Seo } from "@/components/seo";
import { findPublicProjectShare } from "@/db/publicProjects";
import { PixelKitPublicApp, PublicOrganizationContext } from "@/editor";
import { toLocale } from "@/i18n/config";
import { PUBLIC_PAGE_CACHE_CONTROL } from "@/utils/cache-control";
import { reportError } from "@/utils/report-error";
import {
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  projectCardPath,
  projectJsonLd,
  projectSharePath,
  SITE_URL,
  type PublicProjectShare,
} from "@/utils/seo";
import type { GetServerSideProps } from "next";
import { useTranslations } from "next-intl";
import { useRouter } from "next/router";

type PublicProjectPageProps = {
  readonly share: PublicProjectShare | null;
  readonly path: string;
};

async function readShare(projectId: string): Promise<{
  readonly share: PublicProjectShare | null;
  readonly failed: boolean;
}> {
  try {
    return { share: await findPublicProjectShare(projectId), failed: false };
  } catch (error) {
    reportError("Public project share lookup failed:", error);
    return { share: null, failed: true };
  }
}

export const getServerSideProps: GetServerSideProps<
  PublicProjectPageProps
> = async ({ params, res }) => {
  const projectId = typeof params?.id === "string" ? params.id : null;
  if (projectId === null) return { notFound: true };
  const { share, failed } = await readShare(projectId);
  if (share === null && !failed) res.statusCode = 404;
  if (!failed) res.setHeader("Cache-Control", PUBLIC_PAGE_CACHE_CONTROL);
  return {
    props: {
      share,
      path: projectSharePath(projectId),
    },
  };
};

function PublicProjectSeo({ share, path }: PublicProjectPageProps) {
  const t = useTranslations("seo");
  const router = useRouter();
  const locale = toLocale(router.locale);

  if (share === null) {
    return (
      <Seo
        title={t("projectMissing.title")}
        description={t("projectMissing.description")}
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

  const name = share.name.trim() === "" ? t("project.untitled") : share.name;
  const title =
    share.authorName === null
      ? t("project.titleNoAuthor", { name })
      : t("project.title", { name, author: share.authorName });
  const description =
    share.authorName === null
      ? t("project.descriptionNoAuthor", { name })
      : t("project.description", { name, author: share.authorName });

  return (
    <Seo
      title={title}
      description={description}
      path={projectSharePath(share.id)}
      type="article"
      noindex={false}
      keywords={null}
      modifiedTime={share.updatedAt}
      image={{
        url: projectCardPath(share, locale),
        alt: t("project.imageAlt", { name }),
        width: OG_IMAGE_WIDTH,
        height: OG_IMAGE_HEIGHT,
      }}
      structuredData={{
        ...projectJsonLd({ share, description, locale, siteUrl: SITE_URL }),
        name,
      }}
    />
  );
}

const PublicProjectPage = ({ share, path }: PublicProjectPageProps) => {
  return (
    <>
      <PublicProjectSeo share={share} path={path} />
      <PublicOrganizationContext
        value={share === null ? null : share.organization}
      >
        <div className="flex h-dvh w-full flex-col overflow-hidden">
          <PixelKitPublicApp />
        </div>
      </PublicOrganizationContext>
    </>
  );
};

export default PublicProjectPage;
