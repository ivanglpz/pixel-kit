import { Seo } from "@/components/seo";
import {
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  projectCardPath,
  projectJsonLd,
  SITE_URL,
  type PublicProjectShare,
} from "@/config/seo";
import {
  initialPublicPagePath,
  type PublicProjectIndex,
} from "@/domain/public-project";
import { PixelKitPublicApp, PublicOrganizationContext } from "@/editor";
import { toLocale } from "@/i18n/config";
import { useTranslations } from "next-intl";
import Head from "next/head";
import { useRouter } from "next/router";

export type PublicProjectPageProps = {
  readonly share: PublicProjectShare | null;
  readonly path: string;
  readonly index: PublicProjectIndex | null;
};

function MissingProjectSeo({ path }: { readonly path: string }) {
  const t = useTranslations("seo");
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

function FoundProjectSeo({ share }: { readonly share: PublicProjectShare }) {
  const t = useTranslations("seo");
  const router = useRouter();
  const locale = toLocale(router.locale);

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
      path={share.path}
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

function PublicProjectSeo({
  share,
  path,
}: Pick<PublicProjectPageProps, "share" | "path">) {
  if (share === null) return <MissingProjectSeo path={path} />;
  return <FoundProjectSeo share={share} />;
}

export const PublicProjectPage = ({
  share,
  path,
  index,
}: PublicProjectPageProps) => {
  const initialPagePath = index === null ? null : initialPublicPagePath(index);

  return (
    <>
      <PublicProjectSeo share={share} path={path} />
      {initialPagePath !== null && (
        <Head>
          <link
            key="public-initial-page"
            rel="preload"
            as="fetch"
            crossOrigin="anonymous"
            href={initialPagePath}
          />
        </Head>
      )}
      <PublicOrganizationContext
        value={share === null ? null : share.organization}
      >
        <div className="flex h-dvh w-full flex-col overflow-hidden">
          <PixelKitPublicApp
            initialIndex={index}
            projectId={share?.id ?? index?.id ?? null}
          />
        </div>
      </PublicOrganizationContext>
    </>
  );
};
