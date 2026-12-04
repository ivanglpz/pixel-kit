import { parseTutorialSteps } from "@/features/marketing/utils/tutorial-steps";
import { TUTORIAL_ICONS } from "@/features/marketing/utils/tutorial-icons";
import { Button } from "@/components/ui/button";
import {
  TUTORIALS_PATH,
  tutorialPath,
  tutorialPosition,
  type ArticleTutorialSlug,
} from "@/config/tutorials";
import { SELF_HOSTING_GUIDE_URL } from "@/config/links";
import { buildGuestHref } from "@/config/routes";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import { useMessages, useTranslations } from "next-intl";
import Link from "next/link";

interface TutorialArticleProps {
  readonly slug: ArticleTutorialSlug;
}

function TryEditorCard() {
  const t = useTranslations("docs.tutorial");

  return (
    <aside
      aria-labelledby="try-title"
      className="flex flex-col items-start gap-3 rounded-2xl border border-brand/40 bg-brand-soft p-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h2 id="try-title" className="font-semibold text-foreground">
          {t("tryTitle")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("tryDescription")}
        </p>
      </div>
      <Button asChild className="shrink-0 max-sm:w-full">
        <Link href={buildGuestHref()} target="_blank">
          {t("tryCta")}
          <span className="sr-only">{t("newTab")}</span>
          <ArrowRight />
        </Link>
      </Button>
    </aside>
  );
}

function ArticleHeader({ slug }: TutorialArticleProps) {
  const t = useTranslations("docs");
  const { index, total } = tutorialPosition(slug);
  const Icon = TUTORIAL_ICONS[slug];

  return (
    <header>
      <Link
        href={TUTORIALS_PATH}
        className="inline-flex items-center gap-1.5 rounded-sm text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t("tutorial.backToTutorials")}
      </Link>
      <p className="mt-8 flex items-center gap-2 text-sm font-medium text-brand">
        <Icon aria-hidden="true" className="size-4" />
        {t("tutorial.position", { index, total })}
      </p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight text-balance text-foreground sm:text-5xl">
        {t(`tutorials.${slug}.title`)}
      </h1>
      <p className="mt-4 text-lg text-pretty text-muted-foreground">
        {t(`tutorials.${slug}.summary`)}
      </p>
    </header>
  );
}

function StepsSection({ slug }: TutorialArticleProps) {
  const t = useTranslations("docs");
  const steps = parseTutorialSteps(useMessages().docs.tutorials[slug].steps);

  return (
    <section aria-labelledby="steps-title">
      <h2 id="steps-title" className="sr-only">
        {t("tutorial.stepsTitle")}
      </h2>
      <ol className="flex flex-col gap-6">
        {steps.map((step, position) => (
          <li key={step.title} className="flex gap-4">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-on-brand tabular-nums">
              {position + 1}
            </span>
            <div className="flex flex-col gap-1 pt-1">
              <h3 className="font-semibold text-foreground">{step.title}</h3>
              <p className="text-pretty text-muted-foreground">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
      {slug === "self-hosting" && (
        <Button asChild variant="outline" className="mt-6">
          <a href={SELF_HOSTING_GUIDE_URL} target="_blank" rel="noreferrer">
            {t("tutorial.selfHostingGuide")}
            <ExternalLink />
          </a>
        </Button>
      )}
    </section>
  );
}

function ArticleNav({ slug }: TutorialArticleProps) {
  const t = useTranslations("docs");
  const { next } = tutorialPosition(slug);

  return (
    <nav
      aria-label={t("tutorial.navigation")}
      className="flex flex-col gap-3 border-t border-border pt-8 sm:flex-row sm:items-center sm:justify-between"
    >
      <Link
        href={TUTORIALS_PATH}
        className="inline-flex items-center gap-1.5 rounded-sm text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t("tutorial.allTutorials")}
      </Link>
      {next !== null && (
        <Button asChild variant="outline">
          <Link href={tutorialPath(next)}>
            {t("tutorial.next", { title: t(`tutorials.${next}.title`) })}
            <ArrowRight />
          </Link>
        </Button>
      )}
    </nav>
  );
}

export function TutorialArticle({ slug }: TutorialArticleProps) {
  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-10 px-4 py-14 sm:px-6 sm:py-20">
      <ArticleHeader slug={slug} />

      <TryEditorCard />

      <StepsSection slug={slug} />

      <ArticleNav slug={slug} />
    </article>
  );
}
