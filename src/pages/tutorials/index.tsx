import { ClipsGuide, HomeFooter, HomeHeader } from "@/features/marketing";
import { Seo } from "@/components/seo";
import type { NextPageWithLayout } from "@/pages/_app";
import { TUTORIALS_PATH } from "@/config/tutorials";
import { useTranslations } from "next-intl";

const TutorialsPage: NextPageWithLayout = () => {
  const t = useTranslations("docs.clips.seo");

  return (
    <>
      <Seo
        title={t("title")}
        description={t("description")}
        keywords={t("keywords")}
        path={TUTORIALS_PATH}
        image={null}
        type="website"
        noindex={false}
        modifiedTime={null}
        structuredData={null}
      />
      <div className="min-h-dvh shrink-0 bg-background text-foreground select-text">
        <HomeHeader />
        <main id="main">
          <ClipsGuide />
        </main>
        <HomeFooter />
      </div>
    </>
  );
};

export default Object.assign(TutorialsPage, { layout: "Default" as const });
