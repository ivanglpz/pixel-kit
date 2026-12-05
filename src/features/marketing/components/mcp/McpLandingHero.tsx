import { Button } from "@/components/ui/button";
import { MCP_GUIDE_PATH } from "@/domain/access-tokens";
import type { McpLandingAgent } from "@/domain/mcp-landing";
import { BookOpen } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { McpLandingCta } from "./McpLandingCta";

interface McpLandingHeroProps {
  readonly agent: McpLandingAgent;
}

export function McpLandingHero({ agent }: McpLandingHeroProps) {
  const t = useTranslations("mcpLanding.hero");

  return (
    <section
      aria-labelledby="mcp-landing-title"
      className="mx-auto max-w-3xl px-4 pt-16 pb-12 text-center sm:px-6 sm:pt-24"
    >
      <p className="text-sm font-medium text-brand">{t("eyebrow")}</p>
      <h1
        id="mcp-landing-title"
        className="mt-3 text-4xl font-semibold tracking-tight text-balance text-foreground sm:text-5xl"
      >
        {t("title")}
      </h1>
      <p className="mx-auto mt-5 max-w-2xl text-lg text-pretty text-muted-foreground">
        {t("description")}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3 max-sm:flex-col">
        <McpLandingCta
          location="hero"
          agent={agent}
          label={t("cta")}
          size="lg"
        />
        <Button asChild size="lg" variant="outline" className="max-sm:w-full">
          <Link href="#steps">{t("how")}</Link>
        </Button>
      </div>
      <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <BookOpen aria-hidden="true" className="size-3.5" />
        <Link
          href={MCP_GUIDE_PATH}
          className="rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {t("guide")}
        </Link>
      </p>
    </section>
  );
}
