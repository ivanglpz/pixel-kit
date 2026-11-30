import { McpGuide } from "@/components/docs/McpGuide";
import { HomeFooter } from "@/components/home/HomeFooter";
import { HomeHeader } from "@/components/home/HomeHeader";
import { Seo } from "@/components/seo";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { NextPageWithLayout } from "@/pages/_app";
import { MCP_GUIDE_PATH } from "@/utils/accessTokens";
import { useTranslations } from "next-intl";

const McpGuidePage: NextPageWithLayout = () => {
  const t = useTranslations("docs.mcp.seo");

  return (
    <>
      <Seo
        title={t("title")}
        description={t("description")}
        keywords={t("keywords")}
        path={MCP_GUIDE_PATH}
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
            <McpGuide />
          </TooltipProvider>
        </main>
        <HomeFooter />
      </div>
    </>
  );
};
McpGuidePage.layout = "Default";

export default McpGuidePage;
