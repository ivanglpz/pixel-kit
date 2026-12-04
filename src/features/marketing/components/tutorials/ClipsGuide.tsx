import { LOGIN_PATH } from "@/config/trust";
import { ClipCard } from "@/features/marketing/components/tutorials/ClipCard";
import { LazyMcpScene } from "@/features/marketing/components/tutorials/LazyClips";
import { Button } from "@/components/ui/button";
import { TutorialCards } from "@/features/marketing/components/tutorials/TutorialCards";
import { MCP_GUIDE_PATH } from "@/domain/access-tokens";
import { ISSUES_URL } from "@/config/links";
import { buildGuestHref } from "@/config/routes";
import {
  CLIP_GROUPS,
  clipsInGroup,
  type Clip,
} from "@/features/marketing/utils/docs-clips";
import { ArrowRight, Github } from "lucide-react";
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

  return (
    <header className="max-w-2xl">
      <p className="text-sm font-medium text-brand">{t("eyebrow")}</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight text-balance text-foreground sm:text-5xl">
        {t("title")}
      </h1>
      <p className="mt-4 text-lg text-pretty text-muted-foreground">
        {t("intro")}
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Button asChild size="lg" className="max-sm:w-full">
          <Link href={buildGuestHref()}>
            {t("tryCta")}
            <ArrowRight />
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline" className="max-sm:w-full">
          <Link href={LOGIN_PATH}>{t("loginCta")}</Link>
        </Button>
      </div>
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

function GuidesSection() {
  const t = useTranslations("docs.hub");

  return (
    <section aria-labelledby="guides-title" className="flex flex-col gap-4">
      <h2
        id="guides-title"
        className="text-2xl font-semibold tracking-tight text-foreground"
      >
        {t("tutorialsTitle")}
      </h2>
      <TutorialCards />
    </section>
  );
}

function HelpSection() {
  const t = useTranslations("docs.hub");

  return (
    <section
      aria-labelledby="help-title"
      className="flex flex-col items-start gap-3 rounded-2xl border border-border bg-muted/40 p-6 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h2 id="help-title" className="font-semibold text-foreground">
          {t("helpTitle")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("helpDescription")}
        </p>
      </div>
      <Button asChild variant="outline">
        <a href={ISSUES_URL} target="_blank" rel="noreferrer">
          <Github />
          {t("helpCta")}
        </a>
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

      <GuidesSection />

      <HelpSection />
    </article>
  );
}
