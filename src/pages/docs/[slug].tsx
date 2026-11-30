import { TutorialArticle } from "@/components/docs/TutorialArticle";
import { HomeFooter } from "@/components/home/HomeFooter";
import { HomeHeader } from "@/components/home/HomeHeader";
import { Seo } from "@/components/seo";
import { LOCALES } from "@/i18n/config";
import type { NextPageWithLayout } from "@/pages/_app";
import {
  ARTICLE_TUTORIAL_SLUGS,
  isArticleTutorialSlug,
  tutorialPath,
  type ArticleTutorialSlug,
} from "@/utils/docs";
import type { GetStaticPaths, GetStaticProps } from "next";
import { useTranslations } from "next-intl";

interface TutorialPageProps {
  readonly slug: ArticleTutorialSlug;
}

export const getStaticPaths: GetStaticPaths = () => ({
  paths: LOCALES.flatMap((locale) =>
    ARTICLE_TUTORIAL_SLUGS.map((slug) => ({ params: { slug }, locale })),
  ),
  fallback: false,
});

export const getStaticProps: GetStaticProps<TutorialPageProps> = ({
  params,
}) => {
  const slug = params?.slug;
  return isArticleTutorialSlug(slug) ? { props: { slug } } : { notFound: true };
};

const TutorialPage: NextPageWithLayout<TutorialPageProps> = ({ slug }) => {
  const t = useTranslations("docs");

  return (
    <>
      <Seo
        title={t("tutorial.seoTitle", { title: t(`tutorials.${slug}.title`) })}
        description={t(`tutorials.${slug}.summary`)}
        keywords={null}
        path={tutorialPath(slug)}
        image={null}
        type="article"
        noindex={false}
        modifiedTime={null}
        structuredData={null}
      />
      <div className="min-h-dvh shrink-0 bg-background text-foreground select-text">
        <HomeHeader />
        <main id="main">
          <TutorialArticle slug={slug} />
        </main>
        <HomeFooter />
      </div>
    </>
  );
};
TutorialPage.layout = "Default";

export default TutorialPage;
