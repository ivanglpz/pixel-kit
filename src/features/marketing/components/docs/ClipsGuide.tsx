import { ClipCard } from "@/features/marketing/components/docs/ClipCard";
import { LazyMcpScene } from "@/features/marketing/components/docs/LazyClips";
import { Button } from "@/components/ui/button";
import { MCP_GUIDE_PATH } from "@/domain/access-tokens";
import { DOCS_PATH } from "@/config/docs";
import {
  CLIP_GROUPS,
  clipsInGroup,
  type Clip,
} from "@/features/marketing/utils/docs-clips";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

const MCP_CLIPS = clipsInGroup("mcp");

interface ClipGridProps {
  readonly clips: readonly Clip[];
}

function ClipGrid({ clips }: ClipGridProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {clips.map((clip) => (
        <ClipCard key={clip.id} clip={clip} />
      ))}
    </div>
  );
}

function ClipsHeader() {
  const t = useTranslations("docs.clips");
  const tTutorial = useTranslations("docs.tutorial");

  return (
    <header className="max-w-2xl">
      <Link
        href={DOCS_PATH}
        className="inline-flex items-center gap-1.5 rounded-sm text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {tTutorial("backToDocs")}
      </Link>
      <p className="mt-8 text-sm font-medium text-brand">{t("eyebrow")}</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight text-balance text-foreground sm:text-5xl">
        {t("title")}
      </h1>
      <p className="mt-4 text-lg text-pretty text-muted-foreground">
        {t("intro")}
      </p>
    </header>
  );
}

function McpSection() {
  const t = useTranslations("docs.clips");

  return (
    <section aria-labelledby="group-mcp" className="flex flex-col gap-6">
      <div>
        <h2
          id="group-mcp"
          className="text-2xl font-semibold tracking-tight text-foreground"
        >
          {t("groups.mcp")}
        </h2>
        <p className="mt-1 text-muted-foreground">{t("mcp.intro")}</p>
      </div>
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-brand">{t("mcp.takeOne")}</h3>
        <ClipGrid clips={MCP_CLIPS} />
      </div>
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-brand">{t("mcp.takeTwo")}</h3>
        <LazyMcpScene />
      </div>
      <Button asChild variant="outline" className="self-start">
        <Link href={MCP_GUIDE_PATH}>
          {t("mcp.fullGuide")}
          <ArrowRight />
        </Link>
      </Button>
    </section>
  );
}

export function ClipsGuide() {
  const t = useTranslations("docs.clips");

  return (
    <article className="mx-auto flex max-w-5xl flex-col gap-12 px-4 py-14 sm:px-6 sm:py-20">
      <ClipsHeader />

      {CLIP_GROUPS.map((group) => (
        <section
          key={group}
          aria-labelledby={`group-${group}`}
          className="flex flex-col gap-4"
        >
          <h2
            id={`group-${group}`}
            className="text-2xl font-semibold tracking-tight text-foreground"
          >
            {t(`groups.${group}`)}
          </h2>
          <ClipGrid clips={clipsInGroup(group)} />
        </section>
      ))}

      <McpSection />
    </article>
  );
}
