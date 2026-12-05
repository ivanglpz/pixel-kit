import { Seo } from "@/components/seo";
import { MCP_LANDING_PATH } from "@/domain/access-tokens";
import type { McpLandingAgent } from "@/domain/mcp-landing";
import { useTrackMcpLandingViewed } from "@/features/marketing/hooks/useTrackMcpLandingViewed";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { HomeFooter } from "../home/HomeFooter";
import { HomeHeader } from "../home/HomeHeader";
import { McpLandingCta } from "./McpLandingCta";
import { McpLandingHero } from "./McpLandingHero";
import { McpLandingPrompts } from "./McpLandingPrompts";
import { McpLandingSteps } from "./McpLandingSteps";

function McpLandingFinal({ agent }: { readonly agent: McpLandingAgent }) {
  const t = useTranslations("mcpLanding.final");

  return (
    <section
      aria-labelledby="mcp-final-title"
      className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 sm:py-24"
    >
      <h2
        id="mcp-final-title"
        className="text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
      >
        {t("title")}
      </h2>
      <p className="mx-auto mt-4 max-w-xl text-lg text-pretty text-muted-foreground">
        {t("description")}
      </p>
      <div className="mt-8 flex justify-center">
        <McpLandingCta
          location="final"
          agent={agent}
          label={t("cta")}
          size="lg"
        />
      </div>
    </section>
  );
}

export function McpLandingView() {
  const t = useTranslations("mcpLanding.seo");
  const [agent, setAgent] = useState<McpLandingAgent>("claude-code");
  useTrackMcpLandingViewed();

  return (
    <>
      <Seo
        title={t("title")}
        description={t("description")}
        keywords={t("keywords")}
        path={MCP_LANDING_PATH}
        image={null}
        type="website"
        noindex={false}
        modifiedTime={null}
        structuredData={null}
      />
      <div className="min-h-dvh shrink-0 bg-background text-foreground select-text">
        <HomeHeader />
        <main id="main">
          <McpLandingHero agent={agent} />
          <McpLandingSteps agent={agent} onAgentChange={setAgent} />
          <McpLandingPrompts agent={agent} />
          <McpLandingFinal agent={agent} />
        </main>
        <HomeFooter />
      </div>
    </>
  );
}
