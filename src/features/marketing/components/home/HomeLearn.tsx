import { TutorialCards } from "@/features/marketing/components/docs/TutorialCards";
import { Button } from "@/components/ui/button";
import { DOCS_PATH } from "@/utils/docs";
import { buildGuestHref } from "@/utils/organizationRoutes";
import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

export function HomeLearn() {
  const t = useTranslations("landing.learn");

  return (
    <section
      id="learn"
      aria-labelledby="learn-title"
      className="scroll-mt-14 py-20 sm:py-28"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 sm:px-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <p className="text-sm font-medium text-brand">{t("eyebrow")}</p>
            <h2
              id="learn-title"
              className="mt-2 text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
            >
              {t("title")}
            </h2>
            <p className="mt-4 text-lg text-pretty text-muted-foreground">
              {t("description")}
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="max-sm:w-full">
              <Link href={buildGuestHref()}>
                {t("primaryCta")}
                <ArrowRight />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="max-sm:w-full"
            >
              <Link href={DOCS_PATH}>{t("allTutorials")}</Link>
            </Button>
          </div>
        </div>
        <TutorialCards />
      </div>
    </section>
  );
}
