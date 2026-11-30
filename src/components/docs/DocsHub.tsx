import { TutorialCards } from "@/components/docs/TutorialCards";
import { Button } from "@/components/ui/button";
import { ISSUES_URL, TUTORIAL_VIDEO_EMBED_URL } from "@/utils/docs";
import { buildGuestHref } from "@/utils/organizationRoutes";
import { ArrowRight, Github } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

function TourVideo({ embedUrl }: { readonly embedUrl: string }) {
  const t = useTranslations("docs.hub");

  return (
    <section aria-labelledby="tour-title" className="flex flex-col gap-3">
      <div>
        <h2
          id="tour-title"
          className="text-2xl font-semibold tracking-tight text-foreground"
        >
          {t("videoTitle")}
        </h2>
        <p className="mt-1 text-muted-foreground">{t("videoDescription")}</p>
      </div>
      <div className="aspect-video w-full max-w-full overflow-hidden rounded-2xl border border-border bg-muted shadow-sm">
        <iframe
          src={embedUrl}
          title={t("videoFrameTitle")}
          loading="lazy"
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="size-full"
        />
      </div>
    </section>
  );
}

export function DocsHub() {
  const t = useTranslations("docs.hub");

  return (
    <article className="mx-auto flex max-w-5xl flex-col gap-12 px-4 py-14 sm:px-6 sm:py-20">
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

      {TUTORIAL_VIDEO_EMBED_URL !== null && (
        <TourVideo embedUrl={TUTORIAL_VIDEO_EMBED_URL} />
      )}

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
    </article>
  );
}
