import { DocsHub, HomeFooter, HomeHeader } from "@/features/marketing";
import { Seo } from "@/components/seo";
import type { NextPageWithLayout } from "@/pages/_app";
import { DOCS_PATH } from "@/config/docs";
import { useTranslations } from "next-intl";

const DocsPage: NextPageWithLayout = () => {
  const t = useTranslations("docs.hub.seo");

  return (
    <>
      <Seo
        title={t("title")}
        description={t("description")}
        keywords={t("keywords")}
        path={DOCS_PATH}
        image={null}
        type="website"
        noindex={false}
        modifiedTime={null}
        structuredData={null}
      />
      <div className="min-h-dvh shrink-0 bg-background text-foreground select-text">
        <HomeHeader />
        <main id="main">
          <DocsHub />
        </main>
        <HomeFooter />
      </div>
    </>
  );
};

export default Object.assign(DocsPage, { layout: "Default" as const });
