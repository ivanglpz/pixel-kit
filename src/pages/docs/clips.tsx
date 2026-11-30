import { ClipsGuide } from "@/components/docs/ClipsGuide";
import { HomeFooter } from "@/components/home/HomeFooter";
import { HomeHeader } from "@/components/home/HomeHeader";
import { Seo } from "@/components/seo";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { NextPageWithLayout } from "@/pages/_app";
import { CLIPS_PATH } from "@/utils/docsClips";
import { useTranslations } from "next-intl";

const ClipsPage: NextPageWithLayout = () => {
  const t = useTranslations("docs.clips.seo");

  return (
    <>
      <Seo
        title={t("title")}
        description={t("description")}
        keywords={t("keywords")}
        path={CLIPS_PATH}
        image={null}
        type="article"
        noindex={false}
        modifiedTime={null}
        structuredData={null}
      />
      <div className="min-h-dvh shrink-0 bg-background text-foreground select-text">
        <HomeHeader />
        <main id="main">
          <TooltipProvider>
            <ClipsGuide />
          </TooltipProvider>
        </main>
        <HomeFooter />
      </div>
    </>
  );
};
ClipsPage.layout = "Default";

export default ClipsPage;
