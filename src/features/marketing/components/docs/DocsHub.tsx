import { TutorialCards } from "./TutorialCards";
import { Button } from "@/components/ui/button";
import { CLIPS_PATH, ISSUES_URL } from "@/config/docs";
import { buildGuestHref } from "@/config/routes";
import { ArrowRight, Clapperboard, Github } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

function ClipsTeaser() {
  const t = useTranslations("docs.hub");

  return (
    <section
      aria-labelledby="clips-title"
      className="flex flex-col items-start gap-4 rounded-2xl border border-brand/40 bg-brand-soft p-6 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand text-on-brand">
          <Clapperboard aria-hidden="true" className="size-4.5" />
        </span>
        <div>
          <h2 id="clips-title" className="font-semibold text-foreground">
            {t("clipsTitle")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("clipsDescription")}
          </p>
        </div>
      </div>
      <Button asChild className="shrink-0 max-sm:w-full">
        <Link href={CLIPS_PATH}>
          {t("clipsCta")}
          <ArrowRight />
        </Link>
      </Button>
    </section>
  );
}

function HubHeader() {
  const t = useTranslations("docs.hub");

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
          <Link href="/login">{t("loginCta")}</Link>
        </Button>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{t("tryNote")}</p>
    </header>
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

export function DocsHub() {
  const t = useTranslations("docs.hub");

  return (
    <article className="mx-auto flex max-w-5xl flex-col gap-12 px-4 py-14 sm:px-6 sm:py-20">
      <HubHeader />

      <ClipsTeaser />

      <section
        aria-labelledby="tutorials-title"
        className="flex flex-col gap-4"
      >
        <h2
          id="tutorials-title"
          className="text-2xl font-semibold tracking-tight text-foreground"
        >
          {t("tutorialsTitle")}
        </h2>
        <TutorialCards />
      </section>

      <HelpSection />
    </article>
  );
}
